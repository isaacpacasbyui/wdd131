import {initializeApp} from 'firebase/app'
import {initializeAuth,browserSessionPersistence,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,sendEmailVerification,sendPasswordResetEmail} from 'firebase/auth'
import {getFirestore,doc,collection,query,where,getDocs,getDoc,addDoc,updateDoc,deleteDoc,runTransaction} from 'firebase/firestore/lite'
window.FB={initializeApp,initializeAuth,browserSessionPersistence,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,sendEmailVerification,sendPasswordResetEmail,getFirestore,doc,collection,query,where,getDocs,getDoc,addDoc,updateDoc,deleteDoc,runTransaction}
