import Admin from '../models/Admin.js';

// Hàm phụ trợ giúp làm sạch dữ liệu Admin trước khi trả về API
const sanitizeAdmin = (admin) => {
  // Chuyển Mongoose Document thành Object Javascript thông thường
  const adminObj = admin.toObject(); 
  delete adminObj.password_hash;
  
  return adminObj;
};

export const getAllAdmins = async (req, res) => {
  try {
    // -password
    const admins = await Admin.find().select('-password_hash');
    res.status(200).json(admins.map(sanitizeAdmin));
  } catch (error) {
    console.error('Error fetching admins:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getAdminByTeacherId = async (req, res) => {
  try {
    const admin = await Admin.findOne({ teacherId: req.params.teacherId }).select('-password_hash');

    if (!admin) {
      return res.status(404).json({ message: "Can't find admin" });
    }

    res.status(200).json(sanitizeAdmin(admin));
  } catch (error) {
    console.error('Error fetching admin:', error);
    res.status(500).json({ message: error.message });
  }
};

export const createAdmin = async (req, res) => {
  try {
    const { teacherId, password, fullName, email, department } = req.body;
    const newAdmin = new Admin({
      teacherId,
      password_hash: password,
      fullName,
      email,
      department
    });
    const savedAdmin = await newAdmin.save();
    res.status(201).json(sanitizeAdmin(savedAdmin));
  } catch (error) {
    console.error('Error creating admin:', error);
    res.status(500).json({ message: error.message });
  }
};

export const updateAdmin = async (req, res) => {
  try {
    const { password, fullName, email, department } = req.body;

    const updatedAdmin = await Admin.findOneAndUpdate(
      { teacherId: req.params.teacherId },
      {
        ...(password && { password_hash: password }),
        fullName,
        email,
        department,
      },
      { new: true, runValidators: true }
    ).select('-password_hash');

    if (!updatedAdmin) {
      return res.status(404).json({ message: "Can't find admin" });
    }

    res.status(200).json(sanitizeAdmin(updatedAdmin));
  } catch (error) {
    console.error('Error updating admin:', error);
    res.status(500).json({ message: error.message });
  }
};

export const deleteAdmin = async (req, res) => {
  try {
    const deletedAdmin = await Admin.findOneAndDelete({ teacherId: req.params.teacherId }).select('-password_hash');

    if (!deletedAdmin) {
      return res.status(404).json({ message: "Can't find admin" });
    }

    res.status(200).json({ message: 'Admin deleted successfully' });
  } catch (error) {
    console.error('Error deleting admin:', error);
    res.status(500).json({ message: error.message });
  }
};
