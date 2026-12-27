// The only place to change the links. Put the address between the quotes and
// every button on the site uses it. While Steam is empty, the site says
// "Coming to Steam" and the Discord is the main button. With an address,
// the wishlist button comes back by itself.
// Without an address, YouTube and the email stay hidden.
// index.html has the addresses in it as well, for search engines that run no scripts.
window.LINKS = {
  steam: "",   // e.g. https://store.steampowered.com/app/1234567/Too_Many_To_Bury/
  discord: "https://discord.gg/2many2bury",
  youtube: "https://www.youtube.com/@TooManyToBury",
  email: "sean@toomanytobury.com",
  playtest: "10390083",   // the number of the form at Kit that keeps the playtest list, no secret. Empty hides the signup.
};
