const hamburg = document.getElementsByClassName("hamburg")[0];
const menu = document.getElementById("menu");
const nav = document.querySelector("header nav");
document.addEventListener("click",(e)=>{
  hamburg.classList.toggle("menu-open");
  menu.classList.toggle("menu-open");
})

