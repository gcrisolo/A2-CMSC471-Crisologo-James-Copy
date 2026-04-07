// Detect current page
const isWhiteHat = window.location.pathname.includes("whitehat");

// Highlight active tab
document.getElementById("whiteLink").classList.toggle("active", isWhiteHat);
document.getElementById("blackLink").classList.toggle("active", !isWhiteHat);

// Toggle button behavior
document.getElementById("toggleBtn").addEventListener("click", () => {
  if (isWhiteHat) {
    window.location.href = "../blackhat/blackhat.html";
  } else {
    window.location.href = "../whitehat/whitehat.html";
  }
});