FROM nginx:alpine
COPY nginx.conf /etc/nginx/nginx.conf
COPY index.html style.css payment.js /usr/share/nginx/html/
USER nginx
EXPOSE 8080
ENTRYPOINT ["nginx", "-g", "daemon off;"]
