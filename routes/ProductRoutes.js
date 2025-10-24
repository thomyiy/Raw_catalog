const ProductController = require("../controller/ProductController");


module.exports = function(route) {

  route.get("/products/:id", ProductController.getProductById);

  route.post("/products-importFromSSdiam", ProductController.importFromSSdiam);
};
