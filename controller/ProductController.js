const Product = require('../models/ProductModel');
const xlsx = require('xlsx');
const fs = require('fs');
const path = require('path');

exports.createProduct = async (req, res) => {
    try {
        const product = new Product(req.body);
        await product.save();
        res.status(201).json(product);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

exports.importFromSSdiam = async (req, res) => {
  try {
    if (!req.files || !req.files.ssdiamFile) {
      return res.status(400).json({ error: 'Aucun fichier envoyé' });
    }

    const file = req.files.ssdiamFile;
    const uploadPath = path.join(__dirname, '../uploads/', Date.now() + '-' + file.name);

    // Déplacer le fichier dans le dossier uploads
    await file.mv(uploadPath);

    const workbook = xlsx.readFile(uploadPath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = xlsx.utils.sheet_to_json(sheet);
    console.log(rows)
    const products = await Product.insertMany(rows.map(mapSSDiamToProduct));

    fs.unlinkSync(uploadPath); // Nettoyer le fichier uploadé

    res.redirect('/admin-products');
    //res.status(201).json(products);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getProducts = async (req, res) => {
    try {
        const products = await Product.find();
        res.json(products);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Récupérer un produit par ID
exports.getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ error: 'Produit non trouvé' });
        res.json(product);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Mettre à jour un produit
exports.updateProduct = async (req, res) => {
    try {
        const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!product) return res.status(404).json({ error: 'Produit non trouvé' });
        res.json(product);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

// Supprimer un produit
exports.deleteProduct = async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);
        if (!product) return res.status(404).json({ error: 'Produit non trouvé' });
        res.json({ message: 'Produit supprimé' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).render('error', { message: 'Produit non trouvé' });
    res.render('common/product-detail', { product });
  } catch (err) {
    res.status(500).render('error', { message: err.message });
  }
};

function mapSSDiamToProduct(row) {
  function mapEnum(val) {
    if (val === 'EX') return 'Excellent';
    if (val === 'VG') return 'Very Good';
    if (val === 'GD') return 'Good';
    if (val === 'G') return 'Good';
    if (val === 'FR') return 'Fair';
    if (val === 'PR') return 'Poor';
    return val || '';
  }

  function mapFluorescence(val) {
    if (val === 'FNT') return 'Faint';
    if (val === 'MED') return 'Medium';
    if (val === 'None') return 'None';
    if (val === 'SLT') return 'Slight';
    if (val === 'STG') return 'Strong';
    if (val === 'VST') return 'Very Strong';
    return val || '';
  }
  function mapShape(val) {
    if (!val) return '';
    const v = val.toString().trim().toLowerCase();
    if (v === 'round') return 'Round';
    if (v === 'princess') return 'Princess';
    if (v === 'emerald') return 'Emerald';
    if (v === 'asscher') return 'Asscher';
    if (v === 'marquise') return 'Marquise';
    if (v === 'oval') return 'Oval';
    if (v === 'radiant') return 'Radiant';
    if (v === 'pear') return 'Pear';
    if (v === 'heart') return 'Heart';
    if (v === 'cushion') return 'Cushion';
    return '';
  }

  const carat = Number(row['Carat']) || 0;
  const pricePerCarat = Number(row['$/ct']) || 0;
  const price = Math.round(carat * pricePerCarat * 100) / 100;

  return {
    price,
    carat,
    shape: mapShape(row['Shape']),
    color: row['Color'] || '',
    clarity: row['Clarity'] || '',
    cut: mapEnum(row['Cut']) ,
    polish: mapEnum(row['Pol']) ,
    symmetry: mapEnum(row['Sym']),
    fluorescence: mapFluorescence(row['Flo']),
    certificateNumber: row['Certificate No'] || '',
    certificate: row['Lab'] || '',
    // Ajoute d'autres mappings si besoin
  };
}
