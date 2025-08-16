// versi lengkap dengan auto reply tagihan
const wppconnect = require('@wppconnect-team/wppconnect');
const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
app.use(cors());
app.use(express.json());

let client;
let isClientReady = false;

// Mapping command → endpoint Laravel
const commandMap = {
  saldokrd: 'http://localhost:8000/command?command=saldokrd',
  saldotab: 'http://localhost:8000/command?command=saldotab',
  saldodep: 'http://localhost:8000/command?command=saldodep',
  historytab: 'http://localhost:8000/command?command=historytab',
  historydep: 'http://localhost:8000/command?command=historydep',
  historykrd: 'http://localhost:8000/command?command=historykrd',
  tagihan: 'http://localhost:8000/auto-tagihan' // endpoint baru untuk auto reply tagihan
};

// Start WA
function startWhatsApp() {
  wppconnect.create({
    session: 'whatsapp-session',
    headless: 'new',
    protocolTimeout: 120000,
    browserArgs: ['--no-sandbox', '--disable-setuid-sandbox'],
    catchQR: (base64Qr, asciiQR) => console.log('QR:', asciiQR),
  })
  .then((c) => {
    client = c;
    isClientReady = true;
    console.log('✅ WhatsApp ready');

    client.onStateChange((state) => {
      if(state==='DISCONNECTED'||state==='UNPAIRED'){
        isClientReady=false;
        setTimeout(startWhatsApp,5000);
      }
    });

    client.onMessage(async (msg)=>{
      try {
        const [command, param] = msg.body.trim().split(' ');

        if(commandMap[command?.toLowerCase()]){
          let url = commandMap[command.toLowerCase()];

          // untuk command tagihan, param bisa berarti jumlah hari kedepan
          if(command.toLowerCase() === 'tagihan'){
            const hari = param || 1; // default 1 hari
            url += `?hari=${hari}`;
          } else {
            if(!param) return await client.sendText(msg.from,'⚠ Nomor rekening wajib diisi.');
            url += `&rekening=${param}`;
          }

          try{
            const res = await axios.get(url);
            const waMsg = res.data.message || '❌ Data tidak tersedia';
            await client.sendText(msg.from, waMsg);
          }catch(err){
            console.error('❌ Error fetch API:',err.message);
            await client.sendText(msg.from, `❌ Gagal cek data: ${err.message}`);
          }
        }
      } catch(e){
        console.error('❌ onMessage error:', e);
      }
    });
  })
  .catch((err)=>{
    console.error('❌ WA connection failed:',err.message);
    setTimeout(startWhatsApp,5000)
  });
}

// Endpoint manual untuk kirim pesan
app.post('/send-message', async (req,res)=>{
  const {number,message}=req.body;
  if(!client || !isClientReady) return res.status(500).json({success:false,error:'Client belum siap'});
  try{
    const formatted=`${number}@c.us`;
    await client.sendText(formatted,message);
    res.json({success:true});
  }catch(err){
    res.status(500).json({success:false,error:err.message});
  }
});

app.listen(3000,()=>{console.log('🚀 WA server running on port 3000');startWhatsApp();});



// // versi ok-1

// const wppconnect = require('@wppconnect-team/wppconnect');
// const express = require('express');
// const cors = require('cors');
// const axios = require('axios');

// const app = express();
// app.use(cors());
// app.use(express.json());

// let client;
// let isClientReady = false;

// // Mapping command → endpoint Laravel
// const commandMap = {
//   saldokrd: 'http://localhost:8000/command?command=saldokrd',
//   saldotab: 'http://localhost:8000/command?command=saldotab',
//   saldodep: 'http://localhost:8000/command?command=saldodep',
//   historytab: 'http://localhost:8000/command?command=historytab',
//   historydep: 'http://localhost:8000/command?command=historydep',
//   historykrd: 'http://localhost:8000/command?command=historykrd'
// };

// // Start WA
// function startWhatsApp() {
//   wppconnect.create({
//     session: 'whatsapp-session',
//     headless: 'new',
//     protocolTimeout: 120000,
//     browserArgs: ['--no-sandbox', '--disable-setuid-sandbox'],
//     catchQR: (base64Qr, asciiQR) => console.log('QR:', asciiQR),
//   })
//   .then((c) => {
//     client = c;
//     isClientReady = true;
//     console.log('✅ WhatsApp ready');

//     client.onStateChange((state) => {
//       if(state==='DISCONNECTED'||state==='UNPAIRED'){
//         isClientReady=false;
//         setTimeout(startWhatsApp,5000);
//       }
//     });

//     client.onMessage(async (msg)=>{
//       try {
//         const [command, rekening] = msg.body.trim().split(' ');
//         if(commandMap[command?.toLowerCase()]){
//           if(!rekening) return await client.sendText(msg.from,'⚠ Nomor rekening wajib diisi.');
//           const url = commandMap[command.toLowerCase()] + `&rekening=${rekening}`;
//           try{
//             const res = await axios.get(url);
//             const waMsg = res.data.message || '❌ Data tidak tersedia';
//             await client.sendText(msg.from, waMsg);
//           }catch(err){
//             console.error('❌ Error fetch API:',err.message);
//             await client.sendText(msg.from, `❌ Gagal cek data: ${err.message}`);
//           }
//         }
//       } catch(e){
//         console.error('❌ onMessage error:', e);
//       }
//     });
//   })
//   .catch((err)=>{console.error('❌ WA connection failed:',err.message);setTimeout(startWhatsApp,5000)});
// }

// // Endpoint manual
// app.post('/send-message', async (req,res)=>{
//   const {number,message}=req.body;
//   if(!client || !isClientReady) return res.status(500).json({success:false,error:'Client belum siap'});
//   try{
//     const formatted=`${number}@c.us`;
//     await client.sendText(formatted,message);
//     res.json({success:true}); // tanpa pesan tambahan
//   }catch(err){res.status(500).json({success:false,error:err.message});}
// });

// app.listen(3000,()=>{console.log('🚀 WA server running on port 3000');startWhatsApp();});



