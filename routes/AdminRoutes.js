const express = require("express");
const route = express.Router();
const path = require("path");
const fs = require("fs");

const AuthController = require("../controller/AuthController");
const UserController = require("../controller/UserController");
const ProductController = require("../controller/ProductController");
const { Console } = require("console");
const Product = require("../models/ProductModel");
const User = require("../models/UserModel");
const upload = require("../middlewares/multerConfig"); // Importer la configuration Multer
const unzipper = require("unzipper"); // pour gérer la décompression de fichiers ZIP


module.exports = function(route) {

  route.get("/admin-products", async (req, res, next) => {
    try {
      const products = await Product.find({});
      res.render("common/products", { products });
    } catch (err) {
      next(err);
    }
  });

  route.post(
    "/create-product",
    upload.fields([
      { name: "product3d", maxCount: 128 },
      { name: "productimages", maxCount: 10 },
    ]),
    async (req, res, next) => {
      try {
        const { productname } = req.body;
        const product3DImages = req.files["product3d"]
          ? req.files["product3d"].map((file) => path.join(req.uniqueProduct3DFolder,file.originalname))
          : [];
        const productImages = req.files["productimages"]
          ? req.files["productimages"].map((file) => path.join(req.uniqueImageFolder,file.originalname))
          : [];

        // Vérifier si le champ est vide
        if (!productname) {
          return res.status(400).json({ success: false, message: "Le champ `productname` est requis." });
        }

        // Création d'un objet produit à stocker
        const newProduct = new Product({
          name: productname,
          model3D: product3DImages, // Sauvegarde du nom du dossier
          images: productImages,    // Chemin des fichiers d'images
        });

        // Enregistrer dans la base de données
        await newProduct.save();
        res.redirect("/products");
      } catch (err) {
        console.error("Erreur lors de l'enregistrement du produit :", err);
        res.status(500).json({ success: false, message: "Erreur serveur." });
      }
    }
  );



  route.get("/admin-users", async (req, res, next) => {
    try {
      const users = await User.find({});
      res.render("admin/users", { users });
    } catch (err) {
      next(err);
    }
  });

  route.get("/add-product", async (req, res, next) => {
      res.render("products/add-product");
  });

  route.post("/createOrUpdateUser", UserController.createOrUpdateUser);

  route.post("/deleteUser/:id", UserController.deleteUser);


  route.post(
    "/upload-zip",
    upload.single("zipFile"),
    async (req, res) => {
      try {
        console.log("===== Début de la route /admin/upload-zip =====");

        if (!req.file) {
          console.error("Erreur : Aucun fichier fourni.");
          return res.status(400).json({
            success: false,
            message: "Aucun fichier fourni ou fichier invalide.",
          });
        }

        const zipFilePath = req.file.path;
        const extractPath = path.join(process.env.VOLUME_PATH, "/tmp"); // Chemin temporaire pour la décompression
        const finalVolumePath = process.env.VOLUME_PATH; // Chemin final défini par VOLUME_PATH

        console.log("Fichier ZIP reçu :", req.file.originalname);
        console.log("Chemin du ZIP temporaire :", zipFilePath);
        console.log("Dossier d'extraction temporaire :", extractPath);

        // Vérifiez que le dossier d'extraction existe
        if (!fs.existsSync(extractPath)) {
          console.log("Création du dossier temporaire d'extraction...");
          fs.mkdirSync(extractPath, { recursive: true });
        }

        console.log("Lancement de la décompression...");
        fs.createReadStream(zipFilePath)
          .pipe(unzipper.Extract({ path: extractPath }))
          .on("close", async () => {
            console.log("Décompression terminée.");

            // Vérifier le contenu du dossier d'extraction
            const folders = fs
              .readdirSync(extractPath, { withFileTypes: true })
              .filter((dirent) => dirent.isDirectory());

            console.log(`Nombre de dossiers extraits : ${folders.length}`);
            if (folders.length === 0) {
              console.warn("Aucun dossier trouvé après décompression.");
            }

            let createdProducts = [];
            for (const folder of folders) {
              const folderPath = path.join(extractPath, folder.name);
              const finalFolderPath = path.join(finalVolumePath, folder.name); // Chemin final dans VOLUME_PATH

              console.log(`Traitement du dossier : ${folder.name}`);

              try {
                // Déplacer le dossier dans VOLUME_PATH
                console.log(`Déplacement du dossier ${folder.name} vers ${finalFolderPath}...`);
                fs.renameSync(folderPath, finalFolderPath); // Déplacement au lieu de copie
                console.log(`Dossier ${folder.name} déplacé avec succès.`);

                // Lecture du fichier JSON pour créer un produit
                const jsonFile = fs
                  .readdirSync(finalFolderPath)
                  .find((file) => file.endsWith(".json"));

                if (jsonFile) {
                  const jsonFilePath = path.join(finalFolderPath, jsonFile);
                  const jsonData = JSON.parse(
                    fs.readFileSync(jsonFilePath, "utf-8")
                  );
                  console.log(`Données JSON traitées depuis : ${jsonFilePath}`);
                  console.log("Contenu du JSON :", jsonData);

                  // Création du produit basé sur le JSON
                  const newProduct = new Product(jsonData);

                  await newProduct.save();
                  createdProducts.push(newProduct);
                  console.log(`Produit créé avec succès : ${newProduct.name}`);
                } else {
                  console.warn(`Aucun fichier JSON trouvé dans : ${finalFolderPath}`);
                }
              } catch (err) {
                console.error(
                  `Erreur lors du traitement du dossier ${folder.name} :`,
                  err
                );
              }
            }

            console.log("Suppression du fichier ZIP temporaire...");
            fs.unlinkSync(zipFilePath);
            console.log(`Fichier ZIP supprimé : ${zipFilePath}`);


            res.redirect("/products");
            /*res.json({
              success: true,
              message: "Fichier traité avec succès.",
              createdProducts: createdProducts.map((p) => ({
                id: p._id,
                name: p.name,
              })),
            });*/
          })
          .on("error", (err) => {
            console.error("Erreur lors de la décompression :", err);
            res.status(500).json({
              success: false,
              message: "Erreur lors de la décompression du fichier ZIP.",
            });
          });
      } catch (error) {
        console.error("Erreur dans le traitement :", error);
        res.status(500).json({
          success: false,
          message: "Erreur serveur lors du traitement.",
        });
      }
    }
  );
};
