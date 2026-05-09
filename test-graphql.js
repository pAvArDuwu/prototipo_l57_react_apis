fetch('http://localhost:8000/graphql', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  body: JSON.stringify({ query: 'query { rutas { id nombre } }' })
})
.then(res => res.text())
.then(text => console.log(text))
.catch(err => console.error(err));
