(async () => {
  const urls = [
    'https://rcf-mouau-library-foqiyfanv-emeasoprospers-projects.vercel.app/',
    'https://rcf-mouau-library-foqiyfanv-emeasoprospers-projects.vercel.app/OtherBooks.html',
    'https://rcf-mouau-library-foqiyfanv-emeasoprospers-projects.vercel.app/Audios.html',
    'https://rcf-mouau-library-foqiyfanv-emeasoprospers-projects.vercel.app/videos.html',
    'https://rcf-mouau-library-foqiyfanv-emeasoprospers-projects.vercel.app/PastQuest.html'
  ];

  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

  for (const u of urls) {
    try {
      const res = await fetch(u, { cache: 'no-store', headers: { 'User-Agent': ua } });
      const text = await res.text();
      const hasTail = /cdn\.tailwindcss\.com/.test(text);
      const hasOffline = /Service Unavailable|Offline/.test(text);
      console.log(`${u}\n  Status: ${res.status}  TailwindTag:${hasTail}  ContainsOfflineText:${hasOffline}  BodyLen:${text.length}\n`);
    } catch (err) {
      console.log(`${u}\n  ERROR: ${err.message}\n`);
    }
  }
})();
