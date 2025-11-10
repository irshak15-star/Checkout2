import fetch from "node-fetch";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido" });
  }

  const { phoneNumber, paymentMethod } = req.body;
  const CLIENT_ID = "a04b5e54-3bf2-4e1e-9c33-e781c31c6d01";
  const CLIENT_SECRET = "LHYElDI7ZdKUSwsRRK6ypVYCwiOBnMEwmpSMOBf2";
  const WALLET_MPESA = "999773";
  const WALLET_EMOLA = "999774";

  try {
    // 🔑 Gerar token
    const tokenResponse = await fetch("https://e2payments.explicador.co.mz/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "client_credentials",
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET
      })
    });

    const tokenData = await tokenResponse.json();
    const token = tokenData.access_token;

    const walletId = paymentMethod === "emola" ? WALLET_EMOLA : WALLET_MPESA;
    const formattedPhone = phoneNumber.replace('258', '');

    // 💰 Enviar pagamento
    const payResponse = await fetch(`https://e2payments.explicador.co.mz/v1/c2b/mpesa-payment/${walletId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        client_id: CLIENT_ID,
        amount: "10",
        phone: formattedPhone,
        reference: "PagamentoTeste"
      })
    });

    const payResult = await payResponse.text();

    res.status(200).json({ success: true, message: "Pagamento enviado!", response: payResult });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}
