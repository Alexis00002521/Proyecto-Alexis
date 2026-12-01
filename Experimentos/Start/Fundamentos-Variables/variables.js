function printVariablesName(){
    // Tipos de variables en js
    
    //como ponerle nombre a las variables
    // CamelCase o Lower Camel Case:  se escribe pegado y con la primera letra siguiente en mayuscula. 
    const nombreCompleto = "Juan Perez"; 
    console.log("camelCase o Lower Camel Case"+ nombreCompleto);
    
    // snake_case o Underscore: se escribe con guion bajo entre palabras. 
    const nombre_completo = "Juan Perez";
    console.log("snake_case o Underscore "+ nombre_completo);

    // kebab-case: se escribe con guien medio entre palabras pero en js no se puede usar. 
    //const nombre-completo = "Juan Perez"; 
    
    // PascalCase o Upper Camel Case : se escribe pegado y con la primera letra en cada palabra mayuscula.
    const NombreCompleto = "Juan Perez";
    console.log("PascalCase o Upper Camel Case "+ NombreCompleto);

    // UpperCase: se escribe todo en mayuscula y con guion bajo entre palabras.
    const NOMBRE_COMPLETO = "Juan Perez";
    
    // Notda estas pueden comenzar con letras, guion bajo o signo de dolar pero no con numeros.
    const _nombreCompleto = "Juan Perez"; // tambien muy usado en variables privadas o auxiliares
    const $nombreCompleto = "Juan Perez";
    
}

function printConstantes(){

    // tipo de variable por bloque de codigo modificable 
    let variableLocal = 16;
    console.log("constante let: "+ variableLocal);

    // tipo de variable global Modificable evitar el uso de esta. Notaaaaaaaaaaaaaaaaaaaaaaaaaaaa
    var variableGlobal = "9.81 m/s2";
    console.log("constante var: "+ variableGlobal);

    // tipo de variable global No modificable
    const constante = 3.1416;
    console.log("constante const: "+ constante);

};


function printVairiablesType(){
    // tipo string 
    let nombre = "Juan Perez";
    console.log("tipo string: "+ nombre);
    // tipo number 
    let edad = 30;
    console.log("tipo number: "+ edad);
    // tipo boolean
    let esMayor = true;
    console.log("tipo boolean: "+ esMayor);
    // tipo object 
    let persona = {
        nombre: "Juan Perez",
        edad: 30
    };
    console.log("tipo object: "+ JSON.stringify(persona));
    // tipo array 
    let colores = ["rojo", "verde", "azul"];
    console.log("tipo array: "+ colores);
    // tipo function 
    let saludar = function() {
        console.log("Hola, soy " + nombre);
    };
    console.log("tipo function: "+ saludar);
    // tipo undefined 
    let sinValor;
    console.log("tipo undefined: "+ sinValor);
    // tipo null
    let valorNulo = null;
    console.log("tipo null: "+ valorNulo);

};

function printMathOperators(){
    console.log("Operadores en JavaScript : + - * / % ++ --");
};

printVariablesName();
printConstantes();
printVairiablesType();
printMathOperators();

