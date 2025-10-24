const mongoose = require('mongoose');
const { faker } = require('@faker-js/faker');
const Product = require('../models/ProductModel');

mongoose.connect('mongodb://localhost:27017/stoneplatform_dev', { useNewUrlParser: true, useUnifiedTopology: true });

const shapes = ['Round', 'Princess', 'Emerald', 'Asscher', 'Marquise', 'Oval', 'Radiant', 'Pear', 'Heart', 'Cushion'];
const colors = ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'];
const clarities = ['FL', 'IF', 'VVS1', 'VVS2', 'VS1', 'VS2', 'SI1', 'SI2', 'I1', 'I2', 'I3'];
const cuts = ['Excellent', 'Very Good', 'Good', 'Fair', 'Poor'];
const fluorescences = ['None', 'Faint', 'Medium', 'Strong', 'Very Strong'];

async function seedProducts() {
    const products = [];
    for (let i = 0; i < 30; i++) {
        products.push({
            name: faker.commerce.productName(),
            description: faker.lorem.sentence(),
            price: faker.number.int({ min: 100, max: 10000 }),
            carat: faker.number.float({ min: 0.2, max: 5, precision: 0.01 }),
            shape: faker.helpers.arrayElement(shapes),
            color: faker.helpers.arrayElement(colors),
            clarity: faker.helpers.arrayElement(clarities),
            cut: faker.helpers.arrayElement(cuts),
            polish: faker.helpers.arrayElement(cuts),
            symmetry: faker.helpers.arrayElement(cuts),
            fluorescence: faker.helpers.arrayElement(fluorescences),
            certificate: faker.helpers.arrayElement(['GIA', 'IGI', 'HRD', 'AGS']),
            images: [faker.image.url()],
            category: faker.commerce.department(),
            stock: faker.number.int({ min: 1, max: 100 }),
            createdAt: new Date(),
            updatedAt: new Date(),
            status: 'active',
            sku: faker.string.uuid(),
            supplier: faker.company.name()
        });
    }
    await Product.insertMany(products);
    console.log('30 produits ajoutés !');
    mongoose.disconnect();
}

seedProducts();
