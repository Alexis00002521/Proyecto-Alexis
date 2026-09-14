function menuMath(numero1,numero2,operacion){
    switch(true){
        case operacion =="suma":
            return numero1 + numero2;
        case operacion == "resta": 
            return numero1 - numero2;
        case operacion == "multiplicacion":
            return numero1 * numero2;
        case operacion == "division":
            return numero1 / numero2;
    };
};

console.log("resultado de la suma :"+menuMath(10,5,"suma"));
console.log("resultado de la resta :"+menuMath(10,5,"resta"));
console.log("resultado de la multiplicacion :"+menuMath(10,5,"multiplicacion"));
console.log("resultado de la division :"+menuMath(10,5,"division"));
