import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import PostgresRateLimitStore from '../security/postgres-rate-limit-store.js';
import argon2 from 'argon2';
import { z } from 'zod';
import { timingSafeEqual, randomBytes } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import QRCode from 'qrcode';
import { prisma } from '../db.js';
import { requireAuth, requireRole, audit } from '../middleware/auth.js';
import { createTotpSecret, decryptSecret, encryptSecret, verifyTotp, generateRecoveryCodes, hashRecoveryCode, recoveryCodeIndex } from '../security/mfa.js';
const router = Router();
const limitMessage = { error: 'Too many attempts. Wait a while before trying again.' };
const loginLimiter = rateLimit({ windowMs: 15*60*1000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false, message: limitMessage, store: new PostgresRateLimitStore('login') });
const mfaLimiter = rateLimit({ windowMs: 15*60*1000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false, message: limitMessage, store: new PostgresRateLimitStore('mfa') });
const googleLimiter = rateLimit({ windowMs: 15*60*1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false, message: limitMessage, store: new PostgresRateLimitStore('google') });
const passwordOptions = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 };
const safeUser = user => ({ id: user.id, name: user.name, email: user.email, role: user.role, mustChangePassword: Boolean(user.mustChangePassword) });
const equalSecret = (a,b) => { if(typeof a!=='string'||typeof b!=='string')return false;const aa=Buffer.from(a),bb=Buffer.from(b);return aa.length===bb.length&&timingSafeEqual(aa,bb); };
const googleReady = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_CALLBACK_URL);
const googleClient = () => new OAuth2Client(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, process.env.GOOGLE_CALLBACK_URL);
const frontendOrigin = () => process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
function saveSession(req) { return new Promise((resolve,reject)=>req.session.save(err=>err?reject(err):resolve())); }
function regenerateSession(req) { return new Promise((resolve,reject)=>req.session.regenerate(err=>err?reject(err):resolve())); }
async function beginMfa(req,user,provider) {
  await regenerateSession(req);
  req.session.mfaPendingUserId=user.id;
  req.session.mfaProvider=provider;
  req.session.mfaPendingAt=Date.now();
  // Regeneration clears the old CSRF token. Create its replacement before
  // saving so the next MFA request can validate it against the stored session.
  req.csrfToken();
  await saveSession(req);
}
async function pendingUser(req) {
  if (!req.session?.mfaPendingUserId || !req.session?.mfaPendingAt || Date.now()-req.session.mfaPendingAt>10*60*1000) return null;
  return prisma.user.findUnique({where:{id:req.session.mfaPendingUserId}});
}
router.get('/branding',async(req,res,next)=>{try{const keys=['companyName','appName','loginTitle','loginSubtitle','logoImage'];const rows=await prisma.appSetting.findMany({where:{key:{in:keys}}});res.setHeader('Cache-Control','no-store');res.json({branding:Object.fromEntries(rows.map(x=>[x.key,x.value]))});}catch(e){next(e)}});
router.get('/csrf',async(req,res,next)=>{try{const csrfToken=req.csrfToken();await saveSession(req);res.setHeader('Cache-Control','no-store');res.json({csrfToken});}catch(e){console.error('CSRF session save failed:',{name:e?.name,code:e?.code,message:String(e?.message||'').slice(0,300),requestId:req.headers['x-nf-request-id']||req.headers['x-nf-request-id']});next(e);}});
router.get('/mfa/status',async(req,res,next)=>{try{const user=await pendingUser(req);if(!user?.isActive)return res.json({pending:false});res.setHeader('Cache-Control','no-store');res.json({pending:true,setupRequired:!user.totpEnabled,email:user.email,provider:req.session.mfaProvider||'password'});}catch(e){next(e);}});
router.post('/login',loginLimiter,async(req,res,next)=>{try{
  const parsed=z.object({email:z.string().email().max(254),password:z.string().min(1).max(256)}).strict().safeParse(req.body);
  if(!parsed.success)return res.status(400).json({error:'Enter a valid email and password'});
  const email=parsed.data.email.trim().toLowerCase();const user=await prisma.user.findUnique({where:{email}});
  const valid=user?.isActive?await argon2.verify(user.passwordHash,parsed.data.password).catch(()=>false):false;
  if(!user||!user.isActive||!valid)return res.status(401).json({error:'Email or password is incorrect'});
  await beginMfa(req,user,'password');
  return res.json({mfaRequired:true,setupRequired:!user.totpEnabled,mustChangePassword:Boolean(user.mustChangePassword),csrfToken:req.csrfToken()});
}catch(e){next(e);}});
router.post('/mfa/setup',async(req,res,next)=>{try{
  const user=await pendingUser(req);if(!user?.isActive)return res.status(401).json({error:'Sign in again to continue'});
  if(user.totpEnabled)return res.status(409).json({error:'Two-factor authentication is already configured'});
  let secret;
  if(user.totpPendingSecretEncrypted){try{secret=decryptSecret(user.totpPendingSecretEncrypted)}catch{secret=null}}
  if(!secret){const generated=createTotpSecret(user.email);secret=generated.base32;await prisma.user.update({where:{id:user.id},data:{totpPendingSecretEncrypted:encryptSecret(secret)}});}
  const otpauth=`otpauth://totp/${encodeURIComponent(`Distribution Desk:${user.email}`)}?secret=${secret}&issuer=${encodeURIComponent('Distribution Desk')}&algorithm=SHA1&digits=6&period=30`;
  const qrDataUrl=await QRCode.toDataURL(otpauth,{errorCorrectionLevel:'M',margin:1,width:240});
  res.setHeader('Cache-Control','no-store');res.json({qrDataUrl,secret,manualEntry:secret,issuer:'Distribution Desk'});
}catch(e){next(e);}});
router.post('/mfa/verify',mfaLimiter,async(req,res,next)=>{try{
  const body=z.object({token:z.string().regex(/^\d{6}$/).optional(),recoveryCode:z.string().min(16).max(24).optional()}).strict().refine(v=>Boolean(v.token)||Boolean(v.recoveryCode),{message:'Enter an authenticator code or recovery code'}).safeParse(req.body);
  if(!body.success)return res.status(400).json({error:'Enter a 6-digit authenticator code or a valid recovery code'});
  const user=await pendingUser(req);if(!user?.isActive)return res.status(401).json({error:'Sign in again to continue'});
  let secret=null;
  if(user.totpEnabled&&user.totpSecretEncrypted)secret=decryptSecret(user.totpSecretEncrypted);
  else if(user.totpPendingSecretEncrypted)secret=decryptSecret(user.totpPendingSecretEncrypted);
  else return res.status(409).json({error:'Start two-factor setup again'});
  let recoveryCodes=null;
  if(body.data.recoveryCode){
    if(!user.totpEnabled)return res.status(400).json({error:'Recovery codes are available after two-factor setup is completed'});
    const index=recoveryCodeIndex(user.totpRecoveryHashes,body.data.recoveryCode);
    if(index<0)return res.status(401).json({error:'The recovery code is invalid or has already been used'});
    const remaining=[...user.totpRecoveryHashes];remaining.splice(index,1);
    const changed=await prisma.user.updateMany({where:{id:user.id,totpRecoveryHashes:{equals:user.totpRecoveryHashes}},data:{totpRecoveryHashes:remaining}});
    if(changed.count!==1)return res.status(401).json({error:'The recovery code could not be used. Try again with a new code.'});
  } else {
    const verifiedStep=verifyTotp(secret,body.data.token);
    if(verifiedStep===null)return res.status(401).json({error:'The authentication code is incorrect or expired'});
    if(user.totpEnabled){
      const changed=await prisma.user.updateMany({where:{id:user.id,OR:[{totpLastUsedStep:null},{totpLastUsedStep:{lt:BigInt(verifiedStep)}}]},data:{totpLastUsedStep:BigInt(verifiedStep)}});
      if(changed.count!==1)return res.status(401).json({error:'That authentication code has already been used. Wait for the next code.'});
    } else {
      recoveryCodes=generateRecoveryCodes();
      const hashes=recoveryCodes.map(hashRecoveryCode);
      const changed=await prisma.user.updateMany({where:{id:user.id,totpEnabled:false},data:{totpLastUsedStep:BigInt(verifiedStep),totpSecretEncrypted:encryptSecret(secret),totpPendingSecretEncrypted:null,totpEnabled:true,totpRecoveryHashes:hashes}});
      if(changed.count!==1)return res.status(409).json({error:'Two-factor setup has already changed. Sign in again.'});
    }
  }
  const fresh=await prisma.user.findUnique({where:{id:user.id}});const provider=req.session.mfaProvider||'password';
  const response=await new Promise((resolve,reject)=>{
    // Complete the login only after the one-time code or recovery code is consumed.
    regenerateSession(req).then(async()=>{req.session.user=safeUser(fresh);req.session.authenticatedAt=Date.now();req.session.mfaVerifiedAt=Date.now();await saveSession(req);await audit(prisma,req,'LOGIN','User',fresh.id,{provider,mfaMethod:body.data.recoveryCode?'recovery-code':'totp'});resolve({user:safeUser(fresh),csrfToken:req.csrfToken(),...(recoveryCodes?{recoveryCodes}:{})});}).catch(reject);
  });
  res.setHeader('Cache-Control','no-store');return res.json(response);
}catch(e){next(e);}});
router.post('/password/change',async(req,res,next)=>{try{
  const sessionUser=req.session?.user;
  if(!sessionUser?.id||!req.session.mfaVerifiedAt||!req.session.authenticatedAt||Date.now()-req.session.authenticatedAt>12*60*60*1000)return res.status(401).json({error:'Sign in and complete MFA before changing your password'});
  const body=z.object({currentPassword:z.string().min(1).max(128),newPassword:z.string().min(14).max(128)}).strict().safeParse(req.body);
  if(!body.success)return res.status(400).json({error:'Use a new password of at least 14 characters'});
  if(body.data.currentPassword===body.data.newPassword)return res.status(400).json({error:'Choose a password different from the temporary password'});
  const user=await prisma.user.findUnique({where:{id:sessionUser.id}});
  if(!user?.isActive)return res.status(401).json({error:'Account is not active'});
  const valid=await argon2.verify(user.passwordHash,body.data.currentPassword).catch(()=>false);
  if(!valid)return res.status(401).json({error:'Current password is incorrect'});
  const passwordHash=await argon2.hash(body.data.newPassword,passwordOptions);
  const changed=await prisma.user.updateMany({where:{id:user.id,passwordHash:user.passwordHash,mustChangePassword:true},data:{passwordHash,mustChangePassword:false}});
  if(changed.count!==1)return res.status(409).json({error:'Password state changed. Sign in again.'});
  const fresh=await prisma.user.findUnique({where:{id:user.id}});
  req.session.user=safeUser(fresh);await saveSession(req);
  await audit(prisma,req,'CHANGE_INITIAL_PASSWORD','User',user.id);
  res.setHeader('Cache-Control','no-store');return res.json({user:safeUser(fresh),message:'Password changed successfully'});
}catch(e){next(e);}});
router.get('/google',googleLimiter,async(req,res,next)=>{try{
  if(!googleReady())return res.status(503).send('Google sign-in is not configured. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_CALLBACK_URL in backend/.env.');
  const state=randomBytes(32).toString('base64url');req.session.googleOAuthState=state;await saveSession(req);
  const url=googleClient().generateAuthUrl({access_type:'online',prompt:'select_account',scope:['openid','email','profile'],state});res.redirect(url);
}catch(e){next(e);}});
router.get('/google/callback',async(req,res,next)=>{try{
  if(!googleReady())return res.status(503).send('Google sign-in is not configured.');
  const state=typeof req.query.state==='string'?req.query.state:'';const expected=req.session?.googleOAuthState;delete req.session.googleOAuthState;
  if(!equalSecret(state,expected)){await saveSession(req).catch(()=>{});return res.status(400).send('Google sign-in could not be verified. Please try again.');}
  if(req.query.error)return res.redirect(`${frontendOrigin()}/?auth=google-error`);
  if(typeof req.query.code!=='string')return res.status(400).send('Google did not return an authorization code.');
  const {tokens}=await googleClient().getToken(req.query.code);if(!tokens.id_token)return res.status(401).send('Google did not provide a verified identity token.');
  const ticket=await googleClient().verifyIdToken({idToken:tokens.id_token,audience:process.env.GOOGLE_CLIENT_ID});const payload=ticket.getPayload();
  if(!payload?.sub||!payload.email||payload.email_verified!==true)return res.status(403).send('A verified Google email is required.');
  const email=payload.email.trim().toLowerCase();let user=await prisma.user.findUnique({where:{email}});
  // No automatic account creation: an administrator must provision each user first.
  if(!user||!user.isActive)return res.redirect(`${frontendOrigin()}/?auth=google-not-authorized`);
  if(user.googleSub&&user.googleSub!==payload.sub)return res.redirect(`${frontendOrigin()}/?auth=google-account-mismatch`);
  if(!user.googleSub)user=await prisma.user.update({where:{id:user.id},data:{googleSub:payload.sub}});
  await beginMfa(req,user,'google');res.redirect(`${frontendOrigin()}/?auth=mfa-required`);
}catch(e){next(e);}});
router.get('/me',requireAuth,async(req,res,next)=>{try{
  const user=await prisma.user.findUnique({where:{id:req.session.user.id},select:{id:true,name:true,email:true,role:true,isActive:true,totpEnabled:true,mustChangePassword:true}});
  if(!user?.isActive||!user.totpEnabled||!req.session.mfaVerifiedAt)return req.session.destroy(()=>res.status(401).json({error:'Session is no longer valid'}));
  req.session.user=safeUser(user);res.setHeader('Cache-Control','no-store');res.json({user:req.session.user,mfaEnabled:true,mustChangePassword:user.mustChangePassword});
}catch(e){next(e);}});
router.post('/logout',(req,res,next)=>{const userId=req.session?.user?.id||null;req.session.destroy(err=>{if(err)return next(err);res.clearCookie(process.env.NODE_ENV==='production'?'__Host-dd.sid':'dd.sid',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/'});audit(prisma,{...req,session:{user:{id:userId}}},'LOGOUT','User',userId);res.status(204).end();});});
router.post('/bootstrap', async (req, res, next) => {
  let stage = 'secret-check';

  try {
    const configuredSecret = process.env.BOOTSTRAP_SECRET;
    if (
      typeof configuredSecret !== 'string' ||
      Buffer.byteLength(configuredSecret) < 32 ||
      !equalSecret(req.get('X-Bootstrap-Secret'), configuredSecret)
    ) {
      return res.status(404).json({ error: 'Not found' });
    }

    stage = 'validate-input';
    const parsed = z.object({
      name: z.string().trim().min(2).max(100),
      email: z.string().email().max(254),
      password: z.string().min(14).max(128)
    }).strict().safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: 'Provide a name, valid email, and password of at least 14 characters'
      });
    }

    stage = 'hash-password';
    const passwordHash = await argon2.hash(parsed.data.password, passwordOptions);

    stage = 'create-admin';
    const user = await prisma.$transaction(async tx => {
      // Return a boolean instead of PostgreSQL's void type so Prisma can decode
      // the result while the transaction-scoped lock remains held.
      await tx.$queryRaw`WITH lock_result AS MATERIALIZED (SELECT pg_advisory_xact_lock(684201267)) SELECT 1::int AS locked FROM lock_result`;

      if (await tx.user.count() > 0) return null;

      return tx.user.create({
        data: {
          mustChangePassword: true,
          name: parsed.data.name,
          email: parsed.data.email.trim().toLowerCase(),
          passwordHash,
          role: 'ADMIN'
        }
      });
    }, { maxWait: 10000, timeout: 20000 });

    if (!user) {
      return res.status(403).json({ error: 'Initial administrator already exists' });
    }

    stage = 'start-mfa-session';
    await beginMfa(req, user, 'password');

    res.setHeader('Cache-Control', 'no-store');
    return res.status(201).json({
      mfaRequired: true,
      setupRequired: true,
      csrfToken: req.csrfToken()
    });
  } catch (e) {
    // Never log request bodies, passwords, email addresses, cookies, or secrets.
    console.error('BOOTSTRAP FAILURE:', {
      stage,
      name: e?.name,
      code: e?.code,
      message: String(e?.message || '').slice(0, 400),
      requestId: req.headers['x-nf-request-id'] || undefined
    });

    if (e?.code === 'P2002') {
      return res.status(409).json({ error: 'A user with this email already exists' });
    }
    return next(e);
  }
});
router.post('/users',requireAuth,requireRole('ADMIN'),async(req,res,next)=>{try{
  const d=z.object({name:z.string().trim().min(2).max(100),email:z.string().email().max(254),password:z.string().min(14).max(128),role:z.enum(['ADMIN','MANAGER','STAFF'])}).strict().parse(req.body);
  const user=await prisma.user.create({data:{name:d.name,email:d.email.trim().toLowerCase(),passwordHash:await argon2.hash(d.password,passwordOptions),role:d.role}});
  await audit(prisma,req,'CREATE','User',user.id,{role:user.role});res.status(201).json({item:safeUser(user)});
}catch(e){if(e.name==='ZodError')return res.status(400).json({error:'Invalid user details or password'});if(e.code==='P2002')return res.status(409).json({error:'A user with this email already exists'});next(e);}});
router.post('/users/:id/reset-mfa',requireAuth,requireRole('ADMIN'),async(req,res,next)=>{try{
  if(req.params.id===req.session.user.id)return res.status(400).json({error:'You cannot reset your own MFA from this screen'});
  const user=await prisma.user.update({where:{id:req.params.id},data:{totpSecretEncrypted:null,totpPendingSecretEncrypted:null,totpEnabled:false,totpLastUsedStep:null,totpRecoveryHashes:null},select:{id:true,name:true,email:true,role:true,isActive:true}});
  await audit(prisma,req,'RESET_MFA','User',user.id,{reason:'Administrator recovery'});
  res.json({item:user,message:'Two-factor authentication reset. The user must enroll again at their next sign-in.'});
}catch(e){next(e);}});
router.patch('/users/:id/status',requireAuth,requireRole('ADMIN'),async(req,res,next)=>{try{
  if(req.params.id===req.session.user.id&&req.body?.isActive===false)return res.status(400).json({error:'You cannot deactivate your own account'});
  const body=z.object({isActive:z.boolean()}).strict().parse(req.body);const user=await prisma.user.update({where:{id:req.params.id},data:{isActive:body.isActive},select:{id:true,name:true,email:true,role:true,isActive:true}});
  await audit(prisma,req,body.isActive?'ACTIVATE':'DEACTIVATE','User',user.id);res.json({item:user});
}catch(e){if(e.name==='ZodError')return res.status(400).json({error:'Invalid status'});next(e);}});
export default router;
