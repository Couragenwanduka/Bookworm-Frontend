import { createRequire } from 'module';

const require = createRequire(import.meta.url);

/** @type {import('tailwindcss').Config} */
export const content = [
  "./index.html",
  "./src/**/*.{js,ts,jsx,tsx}",
];
export const theme = {
  extend: {
    colors: {
      'primaryColor':'#192E31',
      'secondaryColor':'#FFC25E'
      

    },
    fontFamily: {
      inter: ['Inter', 'sans-serif'], 
    },
    margin: {
     

    },
    height:{
     
    },
    width:{
     
    
    },
  },
};
export const plugins = [];
