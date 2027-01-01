export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) {
    res.status(401).json({ ok: false });
    return;
  }

  const hook = process.env.VERCEL_DEPLOY_HOOK;
  if (!hook) {
    res.status(500).json({ ok: false, erreur: 'VERCEL_DEPLOY_HOOK manquant' });
    return;
  }

  const reponse = await fetch(hook, { method: 'POST' });
  res.status(reponse.ok ? 200 : 502).json({ ok: reponse.ok });
}
