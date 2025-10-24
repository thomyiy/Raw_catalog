// controller/UserController.js
const User = require('../models/UserModel');

exports.createOrUpdateUser = async (req, res) => {
  try {
    const { _id, name, email, role, password } = req.body;
    if (_id) {
      // Mise à jour
      await User.findByIdAndUpdate(_id, { name, email, role, password });
    } else {
      // Création
      const user = new User({ name, email, role, password });
      await user.save();
    }
    res.redirect('/admin-users');
  } catch (err) {
    console.log(err)
    res.status(400).send('Erreur lors de la création ou modification de l\'utilisateur');
  }
};

exports.deleteUser = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.redirect('/admin-users');
  } catch (err) {
    res.status(400).send('Erreur lors de la suppression de l\'utilisateur');
  }
};
