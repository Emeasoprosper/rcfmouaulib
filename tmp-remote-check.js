(async () => {
  const urls = [
    'https://rcf-mouau-library-223r1lqp9-emeasoprospers-projects.vercel.app/',
    'https://rcf-mouau-library-223r1lqp9-emeasoprospers-projects.vercel.app/OtherBooks.html',
    'https://rcf-mouau-library-223r1lqp9-emeasoprospers-projects.vercel.app/Audios.html',
    'https://rcf-mouau-library-223r1lqp9-emeasoprospers-projects.vercel.app/videos.html',
    'https://rcf-mouau-library-223r1lqp9-emeasoprospers-projects.vercel.app/PastQuest.html'
  ];

  for (const u of urls) {
    try {
      const res = await fetch(u, { cache: 'no-store' });
      const text = await res.text();
      const hasTail = /cdn\.tailwindcss\.com/.test(text);
      const hasOffline = /Service Unavailable|Offline/.test(text);
      console.log(`${u}\n  Status: ${res.status}  TailwindTag:${hasTail}  ContainsOfflineText:${hasOffline}  BodyLen:${text.length}\n`);
    } catch (err) {
      console.log(`${u}\n  ERROR: ${err.message}\n`);
    }
  }
})();
