module.exports = [
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),
"[project]/src/app/products/[slug]/page.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>ProductPage,
    "generateMetadata",
    ()=>generateMetadata,
    "generateStaticParams",
    ()=>generateStaticParams
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$api$2f$navigation$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/next/dist/api/navigation.react-server.js [app-rsc] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$components$2f$navigation$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/components/navigation.react-server.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$layout$2f$Footer$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/layout/Footer.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$layout$2f$Navbar$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/layout/Navbar.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$products$2f$ProductDetailView$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/products/ProductDetailView.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$data$2f$products$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/data/products.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$data$2f$site$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/data/site.ts [app-rsc] (ecmascript)");
;
;
;
;
;
;
;
function generateStaticParams() {
    return __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$data$2f$products$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["flavours"].map((flavour)=>({
            slug: flavour.slug
        }));
}
async function generateMetadata({ params }) {
    const { slug } = await params;
    const product = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$data$2f$products$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getFlavourBySlug"])(slug);
    if (!product) {
        return {
            title: `Product Not Found | ${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$data$2f$site$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["site"].brand}`
        };
    }
    const imageUrl = `https://tridevanaturals.netlify.app${product.image}`;
    return {
        title: `${product.name} – ₹${product.price}/kg | ${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$data$2f$site$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["site"].brand} – ${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$data$2f$site$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["site"].tagline}`,
        description: `${product.intro} ${product.description}`,
        openGraph: {
            title: `${product.name} | ${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$data$2f$site$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["site"].brand}`,
            description: product.intro,
            images: [
                {
                    url: imageUrl,
                    alt: product.name
                }
            ]
        },
        twitter: {
            card: 'summary_large_image',
            title: `${product.name} | ${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$data$2f$site$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["site"].brand}`,
            description: product.intro,
            images: [
                imageUrl
            ]
        }
    };
}
async function ProductPage({ params }) {
    const { slug } = await params;
    const product = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$data$2f$products$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getFlavourBySlug"])(slug);
    if (!product) {
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$components$2f$navigation$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["notFound"])();
    }
    const otherFlavours = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$data$2f$products$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["flavours"].filter((f)=>f.slug !== product.slug);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$layout$2f$Navbar$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Navbar"], {}, void 0, false, {
                fileName: "[project]/src/app/products/[slug]/page.tsx",
                lineNumber: 62,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$products$2f$ProductDetailView$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["ProductDetailView"], {
                    product: product,
                    otherFlavours: otherFlavours
                }, void 0, false, {
                    fileName: "[project]/src/app/products/[slug]/page.tsx",
                    lineNumber: 64,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/app/products/[slug]/page.tsx",
                lineNumber: 63,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$layout$2f$Footer$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Footer"], {}, void 0, false, {
                fileName: "[project]/src/app/products/[slug]/page.tsx",
                lineNumber: 66,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/app/products/[slug]/page.tsx",
        lineNumber: 61,
        columnNumber: 5
    }, this);
}
}),
"[project]/src/app/products/[slug]/page.tsx [app-rsc] (ecmascript, Next.js Server Component)", (function(__turbopack_context__){

__turbopack_context__.n(__turbopack_context__.i("[project]/src/app/products/[slug]/page.tsx [app-rsc] (ecmascript)"));
}),
"[project]/src/components/layout/Footer.tsx [app-rsc] (client reference proxy)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Footer",
    ()=>Footer
]);
// This file is generated by next-core EcmascriptClientReferenceModule.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-server-dom-turbopack-server.js [app-rsc] (ecmascript)");
;
const Footer = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call Footer() from the server but Footer is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/src/components/layout/Footer.tsx", "Footer");
}),
"[project]/src/components/layout/Footer.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$layout$2f$Footer$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__ = __turbopack_context__.i("[project]/src/components/layout/Footer.tsx [app-rsc] (client reference proxy)");
;
__turbopack_context__.n(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$layout$2f$Footer$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__);
}),
"[project]/src/components/layout/Navbar.tsx [app-rsc] (client reference proxy)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Navbar",
    ()=>Navbar
]);
// This file is generated by next-core EcmascriptClientReferenceModule.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-server-dom-turbopack-server.js [app-rsc] (ecmascript)");
;
const Navbar = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call Navbar() from the server but Navbar is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/src/components/layout/Navbar.tsx", "Navbar");
}),
"[project]/src/components/layout/Navbar.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$layout$2f$Navbar$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__ = __turbopack_context__.i("[project]/src/components/layout/Navbar.tsx [app-rsc] (client reference proxy)");
;
__turbopack_context__.n(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$layout$2f$Navbar$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__);
}),
"[project]/src/components/products/ProductDetailView.tsx [app-rsc] (client reference proxy)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ProductDetailView",
    ()=>ProductDetailView
]);
// This file is generated by next-core EcmascriptClientReferenceModule.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-server-dom-turbopack-server.js [app-rsc] (ecmascript)");
;
const ProductDetailView = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call ProductDetailView() from the server but ProductDetailView is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/src/components/products/ProductDetailView.tsx", "ProductDetailView");
}),
"[project]/src/components/products/ProductDetailView.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$products$2f$ProductDetailView$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__ = __turbopack_context__.i("[project]/src/components/products/ProductDetailView.tsx [app-rsc] (client reference proxy)");
;
__turbopack_context__.n(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$products$2f$ProductDetailView$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__);
}),
"[project]/src/data/products.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "MAKING_PROCESS_STAGES",
    ()=>MAKING_PROCESS_STAGES,
    "flavours",
    ()=>flavours,
    "getFlavourBySlug",
    ()=>getFlavourBySlug
]);
const flavours = [
    {
        slug: 'original',
        name: 'Original Gud (Traditional Jaggery)',
        price: 229,
        image: '/images/products/original.jpg',
        backImage: '/images/products/original-back.jpg',
        intro: 'Pure, unrefined sugarcane jaggery crafted in the time-honoured Indian tradition.',
        description: 'A classic, traditional jaggery flavour.',
        ingredients: [
            'Jaggery (from Sugarcane)'
        ],
        flavourHighlight: 'Celebrates the natural, earthy caramel notes of traditionally prepared sugarcane jaggery with nothing extra added.',
        highlights: [
            '100% natural sugarcane jaggery',
            'Prepared using traditional open-pan boiling',
            'No artificial colours, flavours or preservatives',
            '1 kg sealed pouch pack'
        ],
        whyYouWillLoveIt: [
            {
                title: 'Pure Traditional Taste',
                detail: 'Rich, natural caramel warmth from fresh sugarcane juice without artificial additives.'
            },
            {
                title: 'Everyday Kitchen Versatile',
                detail: 'Ideal as a traditional post-meal sweet or natural sweetener in chai, desserts, and everyday cooking.'
            },
            {
                title: 'Small-Batch Open-Pan Craft',
                detail: 'Slowly concentrated in traditional open pans to preserve authentic texture and aroma.'
            }
        ],
        benefits: [
            'Provides quick energy.',
            'Contains small amounts of minerals such as iron and potassium.',
            'Traditionally used as a natural sweetener.',
            'Alternative to refined sugar, though it is still a form of sugar.'
        ],
        nutritionPer100g: [
            {
                label: 'Energy',
                per100g: '483 kcal'
            },
            {
                label: 'Protein',
                per100g: '0.4 g'
            },
            {
                label: 'Total Carbohydrate',
                per100g: '95.1 g'
            },
            {
                label: 'Total Sugars',
                per100g: '93.5 g'
            },
            {
                label: 'Total Fat',
                per100g: '0.1 g'
            },
            {
                label: 'Dietary Fibre',
                per100g: '0.4 g'
            }
        ]
    },
    {
        slug: 'badam',
        name: 'Badam Gud (Almond Jaggery)',
        price: 459,
        image: '/images/products/badam.jpg',
        backImage: '/images/products/badam-back.jpg',
        intro: 'Wholesome traditional jaggery enriched with crunchy almonds for a rich, nutty bite.',
        description: 'Jaggery blended with almonds.',
        ingredients: [
            'Jaggery',
            'Almonds (Badam)'
        ],
        flavourHighlight: 'Pairs the deep warmth of open-pan jaggery with crisp, hand-selected almonds in every piece.',
        highlights: [
            'Traditional sugarcane jaggery blended with whole & sliced almonds',
            'Rich nutty crunch in every bite',
            'No artificial colours, flavours or preservatives',
            '1 kg sealed pouch pack'
        ],
        whyYouWillLoveIt: [
            {
                title: 'Crunchy Almond Goodness',
                detail: 'Generous almonds add crisp texture and natural nuttiness to smooth traditional jaggery.'
            },
            {
                title: 'Wholesome Post-Meal Treat',
                detail: 'A satisfying traditional bite after meals or alongside warm milk and evening tea.'
            },
            {
                title: 'Clean Ingredient List',
                detail: 'Made simply with sugarcane jaggery and almonds—no artificial colours or preservatives.'
            }
        ],
        benefits: [
            'Almonds provide vitamin E and antioxidants.',
            'Contains healthy fats and plant-based protein.',
            'Provides energy and essential nutrients.'
        ],
        nutritionPer100g: [
            {
                label: 'Energy',
                per100g: '436 kcal'
            },
            {
                label: 'Protein',
                per100g: '8.9 g'
            },
            {
                label: 'Total Carbohydrate',
                per100g: '61.4 g'
            },
            {
                label: 'Total Sugars',
                per100g: '55.1 g'
            },
            {
                label: 'Total Fat',
                per100g: '18.6 g'
            },
            {
                label: 'Dietary Fibre',
                per100g: '3.2 g'
            }
        ]
    },
    {
        slug: 'kaju',
        name: 'Kaju Gud (Cashew Jaggery)',
        price: 429,
        image: '/images/products/kaju.jpg',
        backImage: '/images/products/kaju-back.jpg',
        intro: 'Creamy, buttery cashews folded into warm traditional jaggery for a smooth, indulgent taste.',
        description: 'A nutty cashew-rich flavour.',
        ingredients: [
            'Jaggery',
            'Cashews (Kaju)'
        ],
        flavourHighlight: 'Combines the velvety crunch of cashews with slow-prepared sugarcane jaggery.',
        highlights: [
            'Traditional sugarcane jaggery enriched with cashews',
            'Smooth, buttery nuttiness with soft jaggery texture',
            'No artificial colours, flavours or preservatives',
            '1 kg sealed pouch pack'
        ],
        whyYouWillLoveIt: [
            {
                title: 'Buttery Cashew Richness',
                detail: 'Whole cashews bring a naturally creamy, mellow flavour that pairs effortlessly with caramelised gud.'
            },
            {
                title: 'Festive & Family Favourite',
                detail: 'Loved by both kids and elders as a traditional sweet alternative to processed mithai.'
            },
            {
                title: 'Pure Open-Pan Preparation',
                detail: 'Slowly boiled from fresh sugarcane juice using age-old Indian methods.'
            }
        ],
        benefits: [
            'Rich in healthy unsaturated fats.',
            'Provides magnesium, copper and zinc.',
            'Contains plant-based protein.'
        ],
        nutritionPer100g: [
            {
                label: 'Energy',
                per100g: '432 kcal'
            },
            {
                label: 'Protein',
                per100g: '6.6 g'
            },
            {
                label: 'Total Carbohydrate',
                per100g: '62.1 g'
            },
            {
                label: 'Total Sugars',
                per100g: '57.8 g'
            },
            {
                label: 'Total Fat',
                per100g: '18.4 g'
            },
            {
                label: 'Dietary Fibre',
                per100g: '2.1 g'
            }
        ]
    },
    {
        slug: 'akhrot',
        name: 'Akhrot Gud (Walnut Jaggery)',
        price: 439,
        image: '/images/products/akhrot.jpg',
        backImage: '/images/products/akhrot-back.jpg',
        intro: 'Earthy walnuts blended with traditional jaggery for a deeply satisfying crunch.',
        description: 'Jaggery with walnuts.',
        ingredients: [
            'Jaggery',
            'Walnuts (Akhrot)'
        ],
        flavourHighlight: 'Balances the rich, slightly robust character of walnuts against natural jaggery sweetness.',
        highlights: [
            'Traditional sugarcane jaggery blended with walnuts',
            'Earthy, balanced sweetness with crisp walnut pieces',
            'No artificial colours, flavours or preservatives',
            '1 kg sealed pouch pack'
        ],
        whyYouWillLoveIt: [
            {
                title: 'Distinctive Walnut Depth',
                detail: 'The mild earthy bitterness of walnuts balances jaggery sweetness for a sophisticated flavour.'
            },
            {
                title: 'Naturally Nutrient-Dense',
                detail: 'Walnuts bring plant-based omega-3 (ALA) and antioxidants to a traditional Indian sweet.'
            },
            {
                title: 'Crafted Without Preservatives',
                detail: 'Prepared in small batches from fresh sugarcane juice with zero artificial flavours.'
            }
        ],
        benefits: [
            'Provides omega-3 fatty acids (ALA).',
            'Contains antioxidants and polyphenols.',
            'Provides healthy fats and plant-based nutrients.'
        ],
        nutritionPer100g: [
            {
                label: 'Energy',
                per100g: '440 kcal'
            },
            {
                label: 'Protein',
                per100g: '8.9 g'
            },
            {
                label: 'Total Carbohydrate',
                per100g: '61.1 g'
            },
            {
                label: 'Total Sugars',
                per100g: '55.8 g'
            },
            {
                label: 'Total Fat',
                per100g: '16.9 g'
            },
            {
                label: 'Dietary Fibre',
                per100g: '3.8 g'
            }
        ]
    },
    {
        slug: 'pista',
        name: 'Pista Gud (Pistachio Jaggery)',
        price: 589,
        image: '/images/products/pista.jpg',
        backImage: '/images/products/pista-back.jpg',
        intro: 'A festive, aromatic blend of traditional jaggery and vibrant pistachios.',
        description: 'Pistachio blended jaggery.',
        ingredients: [
            'Jaggery',
            'Pistachios (Pista)'
        ],
        flavourHighlight: 'Offers the delicate, distinct flavour of pistachios folded into golden-brown jaggery.',
        highlights: [
            'Premium pistachio-infused traditional jaggery',
            'Aromatic, vibrant green pista crunch in every cube',
            'No artificial colours, flavours or preservatives',
            '1 kg sealed pouch pack'
        ],
        whyYouWillLoveIt: [
            {
                title: 'Signature Festive Flavour',
                detail: 'Pistachios add an unmistakable royal aroma and delicate crunch to warm golden gud.'
            },
            {
                title: 'Gift-Worthy Quality',
                detail: 'Our most indulgent nut variety—ideal for family sharing and festive gifting.'
            },
            {
                title: 'Authentic Open-Pan Craft',
                detail: 'Pure sugarcane jaggery prepared slowly without synthetic colours or additives.'
            }
        ],
        benefits: [
            'Provides protein and dietary fibre.',
            'Contains vitamin B6 and antioxidants.',
            'Provides healthy fats.'
        ],
        nutritionPer100g: [
            {
                label: 'Energy',
                per100g: '435 kcal'
            },
            {
                label: 'Protein',
                per100g: '8.6 g'
            },
            {
                label: 'Total Carbohydrate',
                per100g: '62.8 g'
            },
            {
                label: 'Total Sugars',
                per100g: '56.1 g'
            },
            {
                label: 'Total Fat',
                per100g: '16.8 g'
            },
            {
                label: 'Dietary Fibre',
                per100g: '3.6 g'
            }
        ]
    },
    {
        slug: 'mixed-dry-fruit',
        name: 'Mixed Dry Fruit Gud',
        price: 489,
        image: '/images/products/mixed-dry-fruit.jpg',
        backImage: '/images/products/mixed-dry-fruit-back.jpg',
        intro: 'Our signature medley combining traditional jaggery with an assortment of rich nuts and seeds.',
        description: 'A blend of jaggery and mixed dry fruits.',
        ingredients: [
            'Jaggery',
            'Almonds',
            'Cashews',
            'Walnuts',
            'Sesame Seeds',
            'Pistachio'
        ],
        flavourHighlight: 'Brings together multiple textures and nutty notes in one generous, traditional treat.',
        highlights: [
            'Loaded with almonds, cashews, walnuts, pistachios & sesame seeds',
            'Multi-layered crunch and rich traditional jaggery flavour',
            'No artificial colours, flavours or preservatives',
            '1 kg sealed pouch pack'
        ],
        whyYouWillLoveIt: [
            {
                title: 'Best of All Nuts & Seeds',
                detail: 'Combines five wholesome dry fruits and seeds in one balanced, flavourful cube.'
            },
            {
                title: 'Rich Texture & Satiety',
                detail: '10.8 g protein and 4.8 g dietary fibre per 100 g from the assorted nuts and seeds.'
            },
            {
                title: 'Traditional Indian Heritage',
                detail: 'Prepared in open pans from fresh sugarcane juice for genuine homemade taste.'
            }
        ],
        benefits: [
            'Combines nutrients from different nuts.',
            'Provides healthy fats, protein and dietary fibre.',
            'Contains vitamins, minerals and antioxidants.'
        ],
        nutritionPer100g: [
            {
                label: 'Energy',
                per100g: '433 kcal'
            },
            {
                label: 'Protein',
                per100g: '10.8 g'
            },
            {
                label: 'Total Carbohydrate',
                per100g: '61.8 g'
            },
            {
                label: 'Total Sugars',
                per100g: '56.2 g'
            },
            {
                label: 'Total Fat',
                per100g: '15.7 g'
            },
            {
                label: 'Dietary Fibre',
                per100g: '4.8 g'
            }
        ]
    },
    {
        slug: 'til-peanut',
        name: 'Til & Peanut Gud (Sesame & Peanut Jaggery)',
        price: 339,
        image: '/images/products/til-peanut.jpg',
        backImage: '/images/products/til-peanut-back.jpg',
        intro: 'A beloved winter-classic pairing of toasted sesame seeds, crunchy peanuts, and traditional jaggery.',
        description: 'A traditional sesame and peanut combination.',
        ingredients: [
            'Jaggery',
            'Sesame Seeds (Til)',
            'Peanuts'
        ],
        flavourHighlight: 'Delivers nostalgic Indian warmth with nutty roasted peanuts and aromatic sesame seeds.',
        highlights: [
            'Classic Indian pairing of sesame seeds (til) and crunchy peanuts',
            '12.7 g protein and 5.6 g dietary fibre per 100 g',
            'No artificial colours, flavours or preservatives',
            '1 kg sealed pouch pack'
        ],
        whyYouWillLoveIt: [
            {
                title: 'Nostalgic Winter Classic',
                detail: 'Brings back the comforting crunch of traditional til-moongfali gud loved across Indian homes.'
            },
            {
                title: 'Protein & Fibre Rich',
                detail: 'Peanuts and sesame seeds naturally boost protein and crunch in every square.'
            },
            {
                title: 'Pure & Unadulterated',
                detail: 'Made with fresh sugarcane jaggery, sesame, and peanuts—no artificial flavours or preservatives.'
            }
        ],
        benefits: [
            'Sesame provides calcium, iron and healthy fats.',
            'Peanuts provide protein and vitamin E.',
            'Contains magnesium and antioxidants.'
        ],
        nutritionPer100g: [
            {
                label: 'Energy',
                per100g: '458 kcal'
            },
            {
                label: 'Protein',
                per100g: '12.7 g'
            },
            {
                label: 'Total Carbohydrate',
                per100g: '62.9 g'
            },
            {
                label: 'Total Sugars',
                per100g: '54.1 g'
            },
            {
                label: 'Total Fat',
                per100g: '17.8 g'
            },
            {
                label: 'Dietary Fibre',
                per100g: '5.6 g'
            }
        ]
    }
];
function getFlavourBySlug(slug) {
    const normalized = slug.replace(/-gud$/, '');
    return flavours.find((f)=>f.slug === slug || f.slug === normalized);
}
const MAKING_PROCESS_STAGES = [
    {
        step: '01',
        title: 'Sugarcane Selection',
        description: 'Good-quality sugarcane is selected as the foundation for traditional jaggery preparation.'
    },
    {
        step: '02',
        title: 'Sugarcane Juice Extraction',
        description: 'Fresh juice is extracted from the harvested sugarcane using traditional pressing methods.'
    },
    {
        step: '03',
        title: 'Traditional Open-Pan Preparation',
        description: 'The extracted juice is transferred into a traditional open pan (kadhai) for preparation.'
    },
    {
        step: '04',
        title: 'Natural Cooking & Concentration',
        description: 'The sugarcane juice is gently cooked and concentrated in the open pan until it thickens naturally.'
    },
    {
        step: '05',
        title: 'Flavour Ingredients',
        description: 'Selected ingredients such as almonds, cashews, walnuts, pistachios, sesame seeds and peanuts are incorporated into their respective varieties.'
    },
    {
        step: '06',
        title: 'Cooling & Preparation',
        description: 'The prepared jaggery is allowed to cool and settle into blocks ready for handling.'
    },
    {
        step: '07',
        title: 'Packaging',
        description: 'Each batch is neatly packed in protective pouches to preserve freshness for customers.'
    }
];
}),
"[project]/src/data/site.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "site",
    ()=>site
]);
const site = {
    brand: 'UUFFF',
    tagline: 'Dil Se Delicious',
    owner: 'Ashish Maan',
    slogan: 'Rooted in Tradition. Crafted with Care.',
    logo: '/images/logo/uufff-logo.jpg',
    /**
   * Business WhatsApp number in international format without '+' or spaces
   * (taken from the official product packaging).
   */ whatsappNumber: '918570025040',
    email: 'info.uufff@gmail.com',
    fssai: '2332009002835',
    packedBy: 'UUFFF JUICES & SHAKES, E-7/1, Shop No. 4, Malviya Nagar, New Delhi-17'
};
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__1cs7t6tqcmbud._.js.map