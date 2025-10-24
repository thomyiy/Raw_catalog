const express = require("express");
const route = express.Router();
const path = require("path");
const fs = require("fs");

const AuthController = require("../controller/AuthController");
const { Console } = require("console");
const Product = require("../models/ProductModel");
const User = require("../models/UserModel");
const mongoose = require("mongoose"); // Importer pour utiliser ObjectId

module.exports = function(route) {

  route.get("/products", async (req, res, next) => {
    try {
      const products = await Product.find({});
      const mappedProducts = products.map(product => {
        const firstImage = product.images && product.images[0]; // Récupérer la première image
        const base64Image = firstImage
          ? fs.readFileSync(path.join(process.env.VOLUME_PATH, product.ref, firstImage), { encoding: "base64" }) // Convertir en base64
          : null;

        return {
          id: product._id,
          ref: product.ref,
          type: product.type,
          name: product.name,
          image: base64Image
        };
      });
      res.render("products/products", { products: mappedProducts });
    } catch (err) {
      next(err);
    }
  });

  route.get("/product/:id", async (req, res, next) => {
    try {
      const product = await Product.findById(req.params.id); // Récupérer un seul produit

      if (!product) {
        return res.status(404).send("Produit introuvable");
      }

      // Conversion des images associées en Base64
      const base64Images = product.materials
        ? product.materials.map((imageGroup) => {
          const { name, images } = imageGroup;

          return {
            name: name,
            images: images.map((imagePath) => {
              try {
                // Création du chemin complet pour chaque image en fonction du produit
                return fs.readFileSync(
                  path.join(
                    process.env.VOLUME_PATH, // Chemin principal
                    product.ref, // Répertoire spécifique au produit
                    imagePath // Nom du fichier image
                  ),
                  { encoding: "base64" }
                ); // Convertir en base64

              } catch (error) {
                console.error(
                  `Erreur lors de la lecture de l'image: ${imagePath}`,
                  error
                );
                return null;
              }
            })
          };
        })
        : [];
      // Convertir la vidéo en base64
      const videoBase64 = await convertVideoToBase64(product);

      if (!videoBase64) {
        return res.status(500).json({ message: "Impossible de convertir la vidéo" });
      }

      // Mapper le produit avec les images transformées
      const mappedProduct = {
        id: product._id,
        ref: product.ref,
        description: product.description,
        tags: product.tags,
        images: base64Images,
        volume: product.volume,
        video: videoBase64,
        price: product.price,
        stones: product.stones
      };

      res.render("products/product-detail", { product: mappedProduct }); // Rendu dans la vue correspondante
    } catch (err) {
      next(err); // Gérer les éventuelles erreurs
    }

  });

  async function convertVideoToBase64(product) {
    try {
      if (!product.video) {
        console.error("Aucune vidéo disponible pour ce produit.");
        return null;
      }

      // Construire le chemin complet de la vidéo
      const videoPath = path.join(process.env.VOLUME_PATH, product.ref, product.video);

      // Vérifier si le fichier vidéo existe
      if (!fs.existsSync(videoPath)) {
        console.error(`Le fichier vidéo n'existe pas : ${videoPath}`);
        return null;
      }

      // Lire le fichier vidéo
      const videoBuffer = fs.readFileSync(videoPath);

      // Définir le type MIME (ajuster si nécessaire, ici pour une vidéo .mp4)
      const mimeType = "video/mp4";

      // Convertir en base64
      const base64Video = `data:${mimeType};base64,${videoBuffer.toString("base64")}`;

      return base64Video;
    } catch (error) {
      console.error("Erreur lors de la conversion de la vidéo en base64 :", error);
      return null;
    }
  }

  route.get("/favorites", async (req, res, next) => {
    try {
      const userId = req.session.userid;

      const user = await User.findById(userId).populate("favorites.productId");

      const mappedProducts = user.favorites.map((favorite) => {
        const product = favorite.productId;
        const firstImage = product.images && product.images[0]; // Récupérer la première image
        const base64Image = firstImage
          ? fs.readFileSync(path.join(process.env.VOLUME_PATH, product.ref, firstImage), { encoding: "base64" }) // Convertir en base64
          : null;

        return {
          id: product._id,
          name: product.name,
          ref: product.ref,
          tags: product.tags,
          image: base64Image
        };
      });

      res.render("products/products", { products: mappedProducts });
    } catch (err) {
      next(err);
    }
  });


  route.get("/selection", async (req, res, next) => {
    try {
      const userId = req.session.userid;

      const user = await User.findById(userId).populate("cart.productId");

      const mappedProducts = user.cart.map((cart) => {
        const product = cart.productId;
        const firstImage = product.images && product.images[0]; // Récupérer la première image
        const base64Image = firstImage
          ? fs.readFileSync(path.join(process.env.VOLUME_PATH, product.ref, firstImage), { encoding: "base64" }) // Convertir en base64
          : null;

        return {
          id: product._id,
          name: product.name,
          ref: product.ref,
          tags: product.tags,
          material: cart.material,
          quantity: cart.quantity,
          price: cart.price,
          finish: cart.finish,
          image: base64Image
        };
      });
      res.render("products/cart", { products: mappedProducts });
    } catch (err) {
      next(err);
    }
  });

  route.delete("/cart/:productId", async (req, res, next) => {
    try {
      const userId = req.session.userid;
      const { productId } = req.params;

      if (!userId) {
        return res.status(401).json({
          status: "fail", // Utilisation de `status` au lieu de `success`
          message: "Non autorisé. Connectez-vous pour continuer."
        });
      }

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({
          status: "fail",
          message: "Utilisateur non trouvé."
        });
      }

      // Filtrer le produit à supprimer
      user.cart = user.cart.filter((item) => item.productId.toString() !== productId);

      // Sauvegarder
      await user.save();

      return res.status(200).json({
        status: "success", // Indique le statut comme une chaîne.
        message: "Produit supprimé du panier avec succès.",
        cart: user.cart
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        status: "error", // Indique une erreur interne.
        message: "Erreur serveur. Veuillez réessayer."
      });
    }
  });


  route.post("/add-to-favorites", async (req, res, next) => {
    try {
      const userId = req.session.userid; // Assurez-vous que l'utilisateur est connecté et que son ID est dans la session
      const productId = req.body.productId; // ID du produit transmis depuis le front-end

      if (!userId || !productId) {
        return res.status(400).json({ message: "Utilisateur ou produit non défini." });
      }

      const user = await User.findById(userId); // Assurez-vous que le modèle User est bien importé
      if (!user) {
        return res.status(404).json({ message: "Utilisateur non trouvé." });
      }

      // Vérifiez si le produit est déjà dans les favoris
      const isAlreadyFavorite = user.favorites.some(fav => fav.productId.toString() === productId);
      if (isAlreadyFavorite) {
        return res.status(400).json({ message: "Le produit est déjà dans les favoris." });
      }

      // Ajouter le produit à la liste des favoris
      user.favorites.push({ productId });
      await user.save();

      return res.status(200).json({ message: "Produit ajouté aux favoris avec succès." });
    } catch (error) {
      console.error("Erreur lors de l'ajout aux favoris :", error);
      next(error);
    }
  });

  route.post("/add-to-cart", async (req, res, next) => {
    try {
      const userId = req.session.userid; // Assurez-vous que l'utilisateur est connecté et que son ID est dans la session
      const productId = req.body.productId; // ID du produit transmis depuis le front-end
      const material = req.body.material;
      const quantity = req.body.quantity;
      const finish = req.body.finish;
      const price = req.body.price;

      if (!userId || !productId) {
        return res.status(400).json({ message: "Utilisateur ou produit non défini." });
      }

      const user = await User.findById(userId); // Assurez-vous que le modèle User est bien importé
      if (!user) {
        return res.status(404).json({ message: "Utilisateur non trouvé." });
      }

      const isAlreadyCart = user.cart.some(item => item.productId.toString() === productId
        && item.material === material
        && item.finish === finish);
      if (isAlreadyCart) {
        return res.status(400).json({ message: "Le produit est déjà dans la sélection." });
      }

      // Ajouter le produit à la liste des favoris
      user.cart.push({ productId: productId, material: material, quantity: quantity, finish: finish, price: price });
      await user.save();

      return res.status(200).json({ message: "Produit ajouté aux favoris avec succès." });
    } catch (error) {
      console.error("Erreur lors de l'ajout aux cart :", error);
      next(error);
    }
  });

  route.patch("/cart", async (req, res, next) => {
    try {
      const userId = req.session.userid; // ID de l'utilisateur connecté
      const quantity = req.body.quantity;
      const productId = req.body.productId;
      const material = req.body.material;
      const finish = req.body.finish;

      console.log("Mise à jour de la quantité :", { userId, productId, material, finish, quantity });
      // Vérification des paramètres
      if (!userId) {
        return res.status(401).json({ success: false, message: "Non autorisé." });
      }

      if (!quantity || !productId|| !material|| !finish) {
        return res.status(400).json({ success: false, message: "Données manquantes." });
      }

      if (quantity < 1) {
        return res.status(400).json({ success: false, message: "Quantité invalide." });
      }

      // Recherche de l'utilisateur et mise à jour de la quantité
      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ success: false, message: "Utilisateur non trouvé." });
      }
      const productObjectId = mongoose.Types.ObjectId(productId);

      const productInCart = user.cart.find(item => item.productId.equals(productObjectId)
        && item.material === material
        && item.finish === finish);
      if (!productInCart) {
        return res.status(404).json({ success: false, message: "Produit non trouvé dans le panier." });
      }

      productInCart.quantity = quantity;
      await user.save();

      const totalCart = user.cart.reduce((sum, item) => {
        const productPrice = item.price || 0; // Prix du produit
        const quantity = item.quantity || 1; // Quantité du produit
        return sum + productPrice * quantity; // Ajouter au total
      }, 0);

      const totalProduct =productInCart.price*productInCart.quantity;

      res.status(200).json({ success: true, message: "Quantité mise à jour avec succès." ,total_cart :totalCart,total_product:totalProduct});
    } catch (error) {
      console.error("Erreur lors de la mise à jour de la quantité :", error);
      res.status(500).json({ success: false, message: "Erreur serveur." });
    }
  });

};
