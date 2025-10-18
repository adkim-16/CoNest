FROM node:lts
# Set working directory
WORKDIR /app

# install node modules
COPY ./package*.json .
RUN npm install

# Copy all files from current directory to working dir in image
COPY . .

# Build Tailwind
RUN npm run build || echo "No build script, skipping."

ENV PORT 80

CMD [ "npm", "start"]