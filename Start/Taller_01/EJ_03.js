function convertTemp(temp,unidad){
    if(unidad === "F"){
        let rest = (temp - 32) * 5/9;
        return rest
    }else if (unidad === "C"){
        let rest = (temp * 9/5) + 32;
        return rest
    };
    return rest = "Unidad no valida";
};

let test = convertTemp(100,"C");
console.log("tu resultado es : "+ test);