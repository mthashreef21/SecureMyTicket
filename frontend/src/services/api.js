import axios from "axios";

export const BACKEND_URL = "https://securemyticket-backend.onrender.com";

const API = axios.create({
    baseURL: `${BACKEND_URL}/api`
});

export default API;