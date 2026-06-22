import Admin from '../models/Admin.js';
import Student from '../models/Student.js';

const getAdminPrivacyCode = () =>
  process.env.ADMIN_PRIVACY_CODE;

const sanitizeUser = (userDocument, role) => {
  const user = userDocument.toObject();
  delete user.password_hash;

  return { ...user, role };
};

const getDuplicateMessage = (error) => {
  if (error?.code !== 11000) return null;

  const duplicateField = Object.keys(error.keyPattern || {})[0];
  const fieldLabels = {
    email: 'Email',
    studentId: 'Mã sinh viên',
    teacherId: 'Mã cán bộ'
  };

  return `${fieldLabels[duplicateField] || 'Thông tin tài khoản'} đã tồn tại`;
};

const validateRole = (role) => ['admin', 'student'].includes(role);

export const register = async (req, res) => {
  try {
    const {
      role,
      password,
      fullName,
      email,
      studentId,
      teacherId,
      phone,
      gender,
      department,
      privacyCode
    } = req.body;

    if (!validateRole(role)) {
      return res.status(400).json({
        message: 'Role phải là admin hoặc student'
      });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        message: 'Mật khẩu phải có ít nhất 6 ký tự'
      });
    }

    if (role === 'admin') {
      if (privacyCode !== getAdminPrivacyCode()) {
        return res.status(403).json({
          message: 'Privacy code của admin không chính xác'
        });
      }

      const admin = await Admin.create({
        teacherId,
        password_hash: password,
        fullName,
        email,
        department
      });

      return res.status(201).json({
        message: 'Đăng ký tài khoản admin thành công',
        user: sanitizeUser(admin, role)
      });
    }

    const student = await Student.create({
      studentId,
      password_hash: password,
      fullName,
      email,
      phone,
      gender
    });

    return res.status(201).json({
      message: 'Đăng ký tài khoản sinh viên thành công',
      user: sanitizeUser(student, role)
    });
  } catch (error) {
    const duplicateMessage = getDuplicateMessage(error);

    if (duplicateMessage) {
      return res.status(409).json({ message: duplicateMessage });
    }

    if (error.name === 'ValidationError') {
      const message = Object.values(error.errors)
        .map((validationError) => validationError.message)
        .join(', ');

      return res.status(400).json({ message });
    }

    console.error('Register error:', error);
    return res.status(500).json({ message: 'Không thể đăng ký tài khoản' });
  }
};

export const login = async (req, res) => {
  try {
    const { role, identifier, password } = req.body;

    if (!validateRole(role)) {
      return res.status(400).json({
        message: 'Role phải là admin hoặc student'
      });
    }

    if (!identifier || !password) {
      return res.status(400).json({
        message: 'Vui lòng nhập mã tài khoản và mật khẩu'
      });
    }

    const Model = role === 'admin' ? Admin : Student;
    const identifierField = role === 'admin' ? 'teacherId' : 'studentId';
    const normalizedIdentifier = identifier.trim().toUpperCase();

    const user = await Model.findOne({
      [identifierField]: normalizedIdentifier
    });

    if (!user || user.password_hash !== password) {
      return res.status(401).json({
        message: 'Mã tài khoản hoặc mật khẩu không chính xác'
      });
    }

    return res.status(200).json({
      message: 'Đăng nhập thành công',
      user: sanitizeUser(user, role)
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Không thể đăng nhập' });
  }
};
