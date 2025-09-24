# Multi-stage build for Node.js application

# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production && npm cache clean --force

# Development stage
FROM node:20-alpine AS development

WORKDIR /app

# Install development dependencies
COPY package*.json ./
RUN npm ci

# Copy source code
COPY . .

# Remove any existing dist directory to avoid conflicts
RUN rm -rf dist

# Expose port
EXPOSE 3000

# Development command
CMD ["npm", "run", "start:dev"]

# Production build stage
FROM node:20-alpine AS production-builder

WORKDIR /app

# Copy package files and install all dependencies
COPY package*.json ./
RUN npm ci

# Copy source code and build
COPY . .
RUN npm run build

# Production stage
FROM node:20-alpine AS production

# Create app user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nestjs -u 1001

WORKDIR /app

# Copy built application
COPY --from=production-builder --chown=nestjs:nodejs /app/dist ./dist
COPY --from=production-builder --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=production-builder --chown=nestjs:nodejs /app/package*.json ./

# Switch to non-root user
USER nestjs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/api/v1/users?limit=1 || exit 1

# Production command
CMD ["npm", "run", "start:prod"]