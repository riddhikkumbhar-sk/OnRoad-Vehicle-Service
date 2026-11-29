  // Role selection functionality
        const roleButtons = document.querySelectorAll('.role-btn');
        const roleContents = document.querySelectorAll('.role-content');
        
        roleButtons.forEach(button => {
            button.addEventListener('click', () => {
                // Remove active class from all buttons
                roleButtons.forEach(btn => btn.classList.remove('active'));
                
                // Add active class to clicked button
                button.classList.add('active');
                
                const role = button.getAttribute('data-role');
                
                // Hide all role contents
                roleContents.forEach(content => content.style.display = 'none');
                
                // Show selected role content
                document.getElementById(`${role}Content`).style.display = 'block';
                
                // Update forms based on auth type
                updateForms();
            });
        });
        
        // Auth toggle functionality
        const authTabs = document.querySelectorAll('.auth-tab');
        const formTitle = document.getElementById('formTitle');
        const formFooter = document.getElementById('formFooter');
        const toggleAuthLink = document.getElementById('toggleAuthLink');
        
        authTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                // Remove active class from all tabs
                authTabs.forEach(t => t.classList.remove('active'));
                
                // Add active class to clicked tab
                tab.classList.add('active');
                
                // Update forms based on auth type
                updateForms();
            });
        });
        
        // Toggle between login and signup
        toggleAuthLink.addEventListener('click', (e) => {
            e.preventDefault();
            const currentAuth = document.querySelector('.auth-tab.active').getAttribute('data-auth');
            const newAuth = currentAuth === 'login' ? 'signup' : 'login';
            
            // Update active tab
            authTabs.forEach(tab => {
                tab.classList.toggle('active', tab.getAttribute('data-auth') === newAuth);
            });
            
            // Update forms
            updateForms();
        });
        
        // Function to update forms based on role and auth type
        function updateForms() {
            const role = document.querySelector('.role-btn.active').getAttribute('data-role');
            const auth = document.querySelector('.auth-tab.active').getAttribute('data-auth');
            
            // Hide all forms
            document.querySelectorAll('.login-form').forEach(form => {
                form.style.display = 'none';
            });
            
            // Show the appropriate form
            document.getElementById(`${role}${auth.charAt(0).toUpperCase() + auth.slice(1)}Form`).style.display = 'flex';
            
            // Update form title and footer
            if (auth === 'login') {
                formTitle.textContent = `Login to Your ${role.charAt(0).toUpperCase() + role.slice(1)} Account`;
                formFooter.innerHTML = `Don't have an account? <a href="#" id="toggleAuthLink">Sign Up</a>`;
            } else {
                formTitle.textContent = `Create ${role.charAt(0).toUpperCase() + role.slice(1)} Account`;
                formFooter.innerHTML = `Already have an account? <a href="#" id="toggleAuthLink">Sign In</a>`;
            }
            
            // Re-attach event listener to the new toggle link
            document.getElementById('toggleAuthLink').addEventListener('click', (e) => {
                e.preventDefault();
                const currentAuth = document.querySelector('.auth-tab.active').getAttribute('data-auth');
                const newAuth = currentAuth === 'login' ? 'signup' : 'login';
                
                // Update active tab
                authTabs.forEach(tab => {
                    tab.classList.toggle('active', tab.getAttribute('data-auth') === newAuth);
                });
                
                // Update forms
                updateForms();
            });
        }
        
        // Form submission
        document.querySelectorAll('.login-form').forEach(form => {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                const role = form.id.replace(/LoginForm|SignupForm/, '');
                const authType = form.id.includes('Login') ? 'login' : 'signup';
                alert(`${role.charAt(0).toUpperCase() + role.slice(1)} ${authType} successful!`);
                // In a real application, you would send the form data to a server here
            });
        });
        
        // Mobile menu toggle
        const hamburger = document.querySelector('.hamburger');
        const navLinks = document.querySelector('.nav-links');
        
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            navLinks.classList.toggle('active');
        });
        
        // Close mobile menu when clicking on a link
        document.querySelectorAll('.nav-links a').forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('active');
                navLinks.classList.remove('active');
            });
        });
        
        // Close mobile menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!navLinks.contains(e.target) && !hamburger.contains(e.target)) {
                hamburger.classList.remove('active');
                navLinks.classList.remove('active');
            }
        });