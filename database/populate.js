const User = require("../models/UserModel");

const populateDatabase = async (req, res) => {
  await createUsers();
};

async function createUsers() {
  var formdatas = [
    {
      name: process.env.ADMIN_NAME,
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
      role: "admin"
    }
  ];

  for (let i = 0; i < formdatas.length; i++) {
    var formdata = formdatas[i]
    var user = await User.count({email: formdata.email})
    if (user === 0) {
      try {

        await User.create(formdata, function (err, res) {
          if (err)
            console.log(err);
          console.log("account created for " + formdata.email)
        });

      } catch (error) {
        console.error(error.message);
      }
    } else
      console.log(formdata.email + " User already exist")
  }
}

module.exports = { populateDatabase };
