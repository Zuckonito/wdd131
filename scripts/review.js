document.addEventListener("DOMContentLoaded", () => {
    // estado actual de localStorage (0)
    let reviewCount = Number(window.localStorage.getItem("reviewCount-ls")) || 0;
    
    // incrementa uno si carga la pagina de confirmacion
    reviewCount++;
    
    // guardar y mostrar el nuevo total
    window.localStorage.setItem("reviewCount-ls", reviewCount);
    document.getElementById("reviewCount").textContent = reviewCount;

    // footer dinamico
    document.getElementById("currentyear").textContent = new Date().getFullYear();
    document.getElementById("lastModified").textContent = `Last Modification: ${document.lastModified}`;
});