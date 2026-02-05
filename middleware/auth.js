const { createClerkClient, verifyToken } = require('@clerk/backend');
const User = require('../models/User');

const clerkClient = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY,
});

const getTokenFromRequest = (req) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    return req.headers.authorization.split(' ')[1];
  }

  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader.match(/__session=([^;]+)/);
  if (match && match[1]) {
    return decodeURIComponent(match[1]);
  }

  return null;
};

// Protect routes - verify Clerk session token
exports.protect = async (req, res, next) => {
  try {
    const token = getTokenFromRequest(req);
    if (!token) {
      console.error('No token found in request headers or cookies');
      return res.status(401).json({
        status: 'error',
        message: 'Not authorized to access this route',
      });
    }

    try {
      // Verify the token using Clerk backend SDK
      const payload = await verifyToken(token, {
        secretKey: process.env.CLERK_SECRET_KEY,
      });

      if (!payload || !payload.sub) {
        console.error('Token verification returned invalid payload:', payload);
        return res.status(401).json({
          status: 'error',
          message: 'Invalid or expired token',
        });
      }

      let user = await User.findOne({ clerkUserId: payload.sub });

      if (!user) {
        if (!process.env.CLERK_SECRET_KEY) {
          return res.status(500).json({
            status: 'error',
            message: 'Server misconfiguration: CLERK_SECRET_KEY is required',
          });
        }

        const clerkUser = await clerkClient.users.getUser(payload.sub);
        const primaryEmail =
          clerkUser.emailAddresses.find((email) => email.id === clerkUser.primaryEmailAddressId) ||
          clerkUser.emailAddresses[0];

        user = await User.create({
          clerkUserId: payload.sub,
          name:
            [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ') ||
            clerkUser.username ||
            primaryEmail?.emailAddress ||
            'User',
          email: primaryEmail?.emailAddress || `${payload.sub}@users.clerk`,
          avatar: clerkUser.imageUrl,
          authProvider: 'clerk',
          isEmailVerified:
            primaryEmail?.verification?.status === 'verified' || clerkUser.emailAddresses.length === 0,
        });
      }

      req.user = user;

      if (!req.user.isActive) {
        return res.status(401).json({
          status: 'error',
          message: 'User account is deactivated',
        });
      }

      next();
    } catch (error) {
      console.error('Token verification error:', error.message);
      return res.status(401).json({
        status: 'error',
        message: 'Invalid or expired token',
      });
    }
  } catch (error) {
    console.error('Auth error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Server error during authentication',
    });
  }
};
