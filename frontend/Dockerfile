# Usar la imagen base de Node 22
FROM node:22-slim

WORKDIR /app

# Instalar pnpm globalmente
RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml* ./

# Instalar todas las dependencias (incluyendo Vite)
RUN pnpm install

COPY . .

# Exponer el puerto por defecto de Vite
EXPOSE 5173

# Arrancar Vite en modo host para permitir conexiones desde la red externa
CMD ["pnpm", "run", "dev", "--host"]
