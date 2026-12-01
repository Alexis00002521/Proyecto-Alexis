function generadorUsuario(fullName){
    minusculas = fullName.toLowerCase();
    sinEspacios = minusculas.replace(/\s/g, "");
    user = sinEspacios + "_dev";
    
    return user;
}

let sure = generadorUsuario("Juan Perez");
console.log("tu nuevo usuario es : "+ sure);