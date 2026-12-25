
const products = [
  { id: 1, name: "iPhone 15", price: 95000, inStock: true },
  { id: 2, name: "Samsung Galaxy A55", price: 45000, inStock: true },
  { id: 3, name: "AirPods Pro", price: 25000, inStock: false },
];

const query = "samsung";

const results =products.filter((product)=>product.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()));

console.log(results)







