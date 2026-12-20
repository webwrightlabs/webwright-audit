// The broken page builds its product list in JavaScript, so crawlers that do not run scripts see almost nothing.
document.getElementById('app').innerHTML = '<p>Our single origin beans are roasted every Monday and shipped the same week. Choose a roast below, add it to your cart and we will grind it for your brewer.</p>';
