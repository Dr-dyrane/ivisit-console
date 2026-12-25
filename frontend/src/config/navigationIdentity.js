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
 '/analytics':{icon:BarChart3,tone:'muted'},
 '/doctors':{icon:Stethoscope,tone:'primary'},
 '/visits':{icon:Calendar,tone:'muted'},
 '/settings':{icon:Settings,tone:'muted'},
 '/ambulances':{icon:Ambulance,tone:'success'},
 '/verification':{icon:FileCheck,tone:'primary'},
 '/wallet':{icon:Wallet,tone:'muted'},
 '/insurance':{icon:Shield,tone:'muted'},
 '/users':{icon:Users,tone:'muted'},
 '/organizations':{icon:Building2,tone:'muted'},
 '/health-news':{icon:Newspaper,tone:'muted'},
 '/support-tickets':{icon:Headphones,tone:'muted'},
 '/subscriptions':{icon:Mail,tone:'muted'},
 '/pricing':{icon:DollarSign,tone:'muted'},
});
export const navigationIdentity = path => Object.prototype.hasOwnProperty.call(NAVIGATION_IDENTITY,path)?NAVIGATION_IDENTITY[path]:{icon:LayoutDashboard,tone:'muted'};
