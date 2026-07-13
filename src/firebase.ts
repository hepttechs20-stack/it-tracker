
// Import the functions you need from the SDKs you need
import { getFirestore } from "firebase/firestore";
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDJxLF8Du5CUFc0mv7tkH9XmVMN5YAylaI",
  authDomain: "it-network-tracker.firebaseapp.com",
  projectId: "it-network-tracker",
  storageBucket: "it-network-tracker.firebasestorage.app",
  messagingSenderId: "573477962547",
  appId: "1:573477962547:web:fb6ddd52b68afebff5b446"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
