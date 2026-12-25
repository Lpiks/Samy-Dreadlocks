const dns = require('dns');
const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        // Fallback to public DNS if the local router fails to resolve Atlas SRV records
        if (process.env.NODE_ENV !== 'production') {
            try {
                dns.setServers(['8.8.8.8', '1.1.1.1']);
            } catch (_) {
                // Ignore if environment forbids changing DNS servers
            }
        }
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('MongoDB Connected');
    } catch (err) {
        console.error('MongoDB Connection Error:', err);
        process.exit(1); // Exit process with failure
    }
};

module.exports = connectDB;
