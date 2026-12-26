import {Search,Bell,LayoutDashboard,Hospital,ClipboardList,Map,BarChart3,Stethoscope,Calendar,Settings,Ambulance,FileCheck,Wallet,Users,Building2,Newspaper,Headphones,Mail,DollarSign,Shield} from 'lucide-react';

// Destination identity is path-based, so aliases (home/today, requests/emergencies)
// cannot drift between the dock, menu, tablet rail and desktop navigation.
export const NAVIGATION_IDENTITY=Object.freeze({
 '/':{icon:LayoutDashboard,tone:'muted'},
 '/search':{icon:Search,tone:'muted'},
 '/notifications':{icon:Bell,tone:'muted'},
 '/hospitals':{icon:Hospital,tone:'success'},
 '/emergencies':{icon:ClipboardList,tone:'primary'},
 '/map':{icon:Map,tone:'success'},
 '/analytics':{icon:BarChart3,tone:'active'},
 '/doctors':{icon:Stethoscope,tone:'primary'},
 '/visits':{icon:Calendar,tone:'primary'},
 '/settings':{icon:Settings,tone:'muted'},
 '/ambulances':{icon:Ambulance,tone:'success'},
 '/verification':{icon:FileCheck,tone:'primary'},
 '/wallet':{icon:Wallet,tone:'success'},
 '/insurance':{icon:Shield,tone:'primary'},
 '/users':{icon:Users,tone:'primary'},
 '/organizations':{icon:Building2,tone:'active'},
 '/health-news':{icon:Newspaper,tone:'primary'},
 '/support-tickets':{icon:Headphones,tone:'active'},
 '/subscriptions':{icon:Mail,tone:'primary'},
 '/pricing':{icon:DollarSign,tone:'success'},
});
export const navigationIdentity = path => Object.prototype.hasOwnProperty.call(NAVIGATION_IDENTITY,path)?NAVIGATION_IDENTITY[path]:{icon:LayoutDashboard,tone:'muted'};
