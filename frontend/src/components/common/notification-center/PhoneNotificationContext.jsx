import React,{createContext,useContext} from 'react';
import {useNotificationCenterController} from './useNotificationCenterController';
const PhoneNotificationContext=createContext(null);
export function PhoneNotificationProvider({children}){
 const controller=useNotificationCenterController();
 return <PhoneNotificationContext.Provider value={controller}>{children}</PhoneNotificationContext.Provider>;
}
export const usePhoneNotifications=()=>useContext(PhoneNotificationContext);
