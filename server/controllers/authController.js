const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { loginValidation } = require('../utils/validation');
const { logEvent } = require('../utils/auditLogger');

// LOGIN
exports.login = async (req, res) => {
    try {
        const { error } = loginValidation(req.body);
        if (error) return res.status(400).json({ message: error.details[0].message });

        const { username, password } = req.body;

        // Check user
        const user = await User.findOne({ username });
        if (!user) {
            logEvent({ req, action: 'LOGIN_FAILED', category: 'auth', actor: username, details: 'Unknown username', status: 'warning' });
            return res.status(400).json({ message: 'User not found' });
        }

        // Check password
        const validPass = await bcrypt.compare(password, user.password);
        if (!validPass) {
            logEvent({ req, action: 'LOGIN_FAILED', category: 'auth', actor: username, details: 'Invalid password', status: 'warning' });
            return res.status(400).json({ message: 'Invalid password' });
        }

        // Create token
        const token = jwt.sign(
            { _id: user._id, role: user.role }, 
            process.env.JWT_SECRET,
            { expiresIn: '1d' } // Critical: Token expires in 1 day
        );
        
        // Send token as HttpOnly cookie (SameSite=None + Secure required for Netlify <-> Vercel)
        const isProd = process.env.NODE_ENV === 'production';
        res.cookie('token', token, {
            httpOnly: true,
            secure: isProd,
            sameSite: isProd ? 'none' : 'lax',
            maxAge: 24 * 60 * 60 * 1000 // 1 day
        });

        logEvent({ req, action: 'LOGIN_SUCCESS', category: 'auth', actor: user.username, targetId: user._id, details: `Role: ${user.role}`, status: 'success' });

        res.json({
            token,
            user: { _id: user._id, username: user.username, role: user.role }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
