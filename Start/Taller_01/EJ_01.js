function descuentos(nombre, precio, porcentajeDescuento){
    let descuento = precio * (porcentajeDescuento / 100);
    let precioFin = precio - descuento;
    console.log(
        nombre + " tiene un precio de "+ 
        precio + "con el " + porcentajeDescuento + 
        "% de descuento, el precio final es: " + precioFin);
}; 

descuentos("Producto A", 100, 10);