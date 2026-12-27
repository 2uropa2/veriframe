// The Korean page always stays Korean. Respect an explicit choice on the default page.
(() => {
  const url = new URL(location.href);
  const english = url.searchParams.get("lang") === "en";
  let chooseEnglish = english;
  try {
    if (english) sessionStorage.setItem("vf-language", "en");
    chooseEnglish ||= sessionStorage.getItem("vf-language") === "en";
  } catch { /* storage is optional */ }
  if (!chooseEnglish && /^ko(-|$)/i.test(navigator.language)) {
    location.replace(new URL("ko/" + url.search + url.hash, url));
  }
})();
