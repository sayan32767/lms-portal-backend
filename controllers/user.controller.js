import { generateToken } from "../utils/generateToken.js";
import { User } from "../models/user.model.js";
import bcrypt from "bcryptjs"
import { deleteMediaFromCloudinary, uploadMedia } from "../utils/cloudinary.js";

export const register = async (req, res) => {
    try {
        const {name, email, password} = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            })
        }
        
        const user = await User.findOne({email});
        if (user) {
            return res.status(400).json({
                success: false,
                message: "User already exists with this email."
            })
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await User.create({
            name,
            email,
            password: hashedPassword,
        })
        return res.status(201).json({
            success:true,
            message: "User Created Successfully!"
        })
    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: "User failed to register"
        })
    }
}

export const login = async (req, res) => {
    try {
        const {email, password} = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            })
        }

        const user = await User.findOne({email});
        if (!user) {
            return res.status(400).json({
                success: false,
                message: "User does not exists with this email."
            })
        }

        const isPasswordMatch = await bcrypt.compare(password, user.password);
        if (!isPasswordMatch) {
            return res.status(400).json({
                success: false,
                message: "Incorrect email or password!"
            })
        }

        generateToken(res, user, `Welcome back ${user.name}`);

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Failed to login"
        })
    }
}

export const logout = async (_, res) => {
  try {
    return res.status(200).cookie("token", "", { maxAge: 0 }).json({
      message: "Logged out successfully.",
      success: true
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Failed to logout"
    });
  }
}

export const getUserProfile = async (req, res) => {
  try {
    const userId = req.id;
    const user = await User.findById(userId).select("-password");
    if (!user) {
        return res.status(404).json({
            message: "Profile not found",
            success: false
        })
    }
    return res.status(200).json({
        success: true,
        user
    })
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Failed to load user"
    });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const userId = req.id;
    const { name } = req.body;
    const profilePhoto = req.file;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        message: "User not found",
        success: false
      });
    }

    // extract public Id of the old image from the URL
    if (user.photoURL) {
      const publicId = user.photoURL.split("/").pop().split(".")[0];
      deleteMediaFromCloudinary(publicId);
    }

    // Upload media to cloudinary
    const cloudResponse = await uploadMedia(profilePhoto.path);

    const {secure_url: photoURL} = cloudResponse;

    const updatedData = { name, photoURL };

    const updatedUser = await User.findByIdAndUpdate(userId, updatedData, {new: true}).select("-password");

    return res.status(200).json({
        success: true,
        user: updatedUser,
        message: "Profile updated successfully"
    })

  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Failed to update profile"
    });
  }
};
