class Producto {
    nombre;
    precio;
    stock;

    constructor(nombre, precio, stock) {
        this.nombre = nombre;
        this.precio = precio;
        this.stock = stock;
    }
}

const miProducto = new Producto("mouse", 25, 10);
const miProducto2 = new Producto("teclado", 50, 5);

console.log(miProducto.nombre, miProducto.precio, miProducto.stock);
console.log(miProducto2.nombre, miProducto2.precio, miProducto2.stock);
