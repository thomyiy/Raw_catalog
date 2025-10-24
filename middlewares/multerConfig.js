const multer = require("multer");
const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");
const { v4: uuidv4 } = require('uuid');

// Charger les variables d'environnement
dotenv.config();
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(process.env.VOLUME_PATH,"/tmp")); // Chemin temporaire pour tests
  },
  filename: function (req, file, cb) {
    cb(null, file.originalname);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // Limite à 500 Mo
  fileFilter: (req, file, cb) => {
    console.log("===== Middleware Multer activé =====");
    console.log("Fichier reçu par Multer :", file.originalname);
    console.log(`Type MIME détecté : ${file.mimetype}`);

    // Validation : vérifier si le fichier est un ZIP valide
    const isZip =
      file.originalname.endsWith(".zip") &&
      (file.mimetype === "application/zip" || file.mimetype === "application/x-zip-compressed");

    if (!isZip) {
      console.error("Rejet du fichier : pas un ZIP valide.");
      return cb(new Error("Le fichier doit être un ZIP valide (extension .zip et type MIME correct)."));
    }

    console.log("Le fichier est validé comme un ZIP.");
    cb(null, true); // Accepter le fichier
  },
});




// Exporter l'instance Multer pour les routes
module.exports = upload;
