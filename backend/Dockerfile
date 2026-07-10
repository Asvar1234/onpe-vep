# Usar la imagen oficial ligera de Node 22
FROM node:22-slim

# Establecer el directorio de trabajo dentro del contenedor
WORKDIR /app

# Instalar pnpm de forma global antes de copiar los archivos de dependencias
RUN npm install -g pnpm

# Copiar los manifiestos de dependencias
COPY package.json pnpm-lock.yaml* ./

# Instalar dependencias del proyecto usando pnpm
RUN pnpm install --prod

# Copiar el resto del código fuente del backend
COPY . .

# Exponer el puerto de la API central
EXPOSE 5000

# El comando de arranque se delega al docker-compose para mayor flexibilidad
CMD ["node", "server.js"]
