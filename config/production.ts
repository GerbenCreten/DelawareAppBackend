export default {
    cors: {
      origins: ['https://hogentwebdevproject.tech'],
    },
    auth: {
      jwt: {
        audience: 'hogentwebdevproject.tech',
        issuer: 'hogentwebdevproject.tech',
        secret: process.env.AUTH_JWT_SECRET, 
      },
      argon: {
        hashLength: 32,
        timeCost: 6,
        memoryCost: 131072,
      },
    },
  };