import './core/global.js';

const page = document.body.dataset.page; // set via <body data-page="home"> in Webflow; pages without it only get global.js

const pages = {
  // home: () => import('./pages/home.js'),   // see pages/example.js for how to add a page
};

if (pages[page]) {
  pages[page]()
    .then((mod) => mod.init?.())
    .catch((err) => console.error(err));
}
