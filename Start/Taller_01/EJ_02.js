function clasFiNota(nota){
    switch(nota>0 && nota<=100){
        case nota < 60: 
            return "Reprobado";
        case nota >= 60 && nota <= 69:
            return "Regular"; 
        case nota >= 70 && nota <= 79:
            return "Bueno";
        case nota >= 80 && nota <= 89: 
            return "Muy Bueno";
        case nota >= 90 && nota <= 100:
            return "Excelente"; 
    }
};

let test = clasFiNota(85); 
console.log("tu resultado es : "+ test);

