// api/checkout.js  (Vercel API route)
// Nota: este handler espera receber POST com JSON { phoneNumber, paymentMethod }
// Usa process.env.CLIENT_ID, CLIENT_SECRET, WALLET_MPESA, WALLET_EMOLA

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { phoneNumber, paymentMethod } = req.body || {};

    if (!phoneNumber) {
      return res.status(400).json({ success: false, error: 'Telefone obrigatório' });
    }

    // Lê credenciais de env
    const CLIENT_ID = process.env.CLIENT_ID;
    const CLIENT_SECRET = process.env.CLIENT_SECRET;
    const WALLET_MPESA = process.env.WALLET_MPESA || '999773';
    const WALLET_EMOLA = process.env.WALLET_EMOLA || '999774';

    if (!CLIENT_ID || !CLIENT_SECRET) {
      return res.status(500).json({ error: 'Credenciais não configuradas no ambiente.' });
    }

    // Gerar token (client_credentials)
    const tokenResp = await fetch('https://e2payments.explicador.co.mz/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'client_credentials',
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET
      })
    });

    if (!tokenResp.ok) {
      const text = await tokenResp.text();
      return res.status(502).json({ error: 'Erro ao obter token', details: text });
    }

    const tokenJson = await tokenResp.json();
    const accessToken = tokenJson.access_token;

    // Prepara payload
    const formattedPhone = String(phoneNumber).replace(/^258/, '');
    const amount = '10';
    const reference = 'PagamentoVercel';

    const walletId = paymentMethod === 'emola' ? WALLET_EMOLA : WALLET_MPESA;
    const paymentType = paymentMethod === 'emola' ? 'emola-payment' : 'mpesa-payment';
    const endpointUrl = `https://e2payments.explicador.co.mz/v1/c2b/${paymentType}/${walletId}`;

    const payload = {
      client_id: CLIENT_ID,
      amount: amount,
      phone: formattedPhone,
      reference: reference
    };

    const paymentResp = await fetch(endpointUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const respText = await paymentResp.text();

    // Tenta parsear JSON; se não for JSON devolve raw
    try {
      const data = JSON.parse(respText);
      if (!paymentResp.ok) {
        return res.status(paymentResp.status).json({ success: false, details: data });
      }
      // pagamento iniciado
      return res.status(200).json({ success: true, data: data });
    } catch (e) {
      // resposta não-JSON
      if (!paymentResp.ok) {
        return res.status(paymentResp.status).json({ success: false, details: respText });
      }
      return res.status(200).json({ success: true, raw: respText });
    }

  } catch (err) {
    console.error('API error:', err);
    return res.status(500).json({ error: 'Erro interno', details: err.message });
  }
}
