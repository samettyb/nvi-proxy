import express, { Request, Response } from 'express';
import cors from 'cors';

const app = express();

app.use(cors());
app.use(express.json());

app.post('/verify-tc', async (req: Request, res: Response) => {
  const { tcKimlikNo, ad, soyad, dogumYili } = req.body;

  if (!tcKimlikNo || !ad || !soyad || !dogumYili) {
    return res.status(400).json({ error: 'Eksik bilgi gönderildi' });
  }

  // NVI'nin sevdiği format
  const normalizedAd = String(ad).toLocaleUpperCase('tr-TR').trim();
  const normalizedSoyad = String(soyad).toLocaleUpperCase('tr-TR').trim();

  const soapBody = `<?xml version="1.0" encoding="utf-8"?>
    <soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
      <soap:Body>
        <TCKimlikNoDogrula xmlns="http://tckimlik.nvi.gov.tr/WS">
          <TCKimlikNo>${tcKimlikNo}</TCKimlikNo>
          <Ad>${normalizedAd}</Ad>
          <Soyad>${normalizedSoyad}</Soyad>
          <DogumYili>${dogumYili}</DogumYili>
        </TCKimlikNoDogrula>
      </soap:Body>
    </soap:Envelope>`;

  try {
    const nviResponse = await fetch('https://tckimlik.nvi.gov.tr/Service/KPSPublic.asmx', {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': 'http://tckimlik.nvi.gov.tr/WS/TCKimlikNoDogrula'
      },
      body: soapBody
    });

    const xmlData = await nviResponse.text();
    const isValid = xmlData.includes('<TCKimlikNoDogrulaResult>true</TCKimlikNoDogrulaResult>');

    return res.status(200).json({ isValid, debug: xmlData });

  } catch (error: any) {
    return res.status(500).json({ error: 'NVI servisine ulaşılamadı' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Proxy port ${PORT} üzerinde çalışıyor.`));