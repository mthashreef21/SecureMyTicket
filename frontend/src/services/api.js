import axios from "axios";

const API = axios.create({
    baseURL:"https://securemyticket-backend.onrender.com/api"
});

export default API;