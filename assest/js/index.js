        // Firebase configuration
        const firebaseConfig = {
            apiKey: "AIzaSyCPs_NSfQvk7AkHXBqHlHxLN2L8tMQCmnM",
            authDomain: "onroadassest.firebaseapp.com",
            databaseURL: "https://onroadassest-default-rtdb.firebaseio.com",
            projectId: "onroadassest",
            storageBucket: "onroadassest.firebasestorage.app",
            messagingSenderId: "894270726321",
            appId: "1:894270726321:web:39ed2c38dd69449f6d0290",
            measurementId: "G-GV418TMBC0"
        };

        // Initialize Firebase
        firebase.initializeApp(firebaseConfig);
        const auth = firebase.auth();
        const database = firebase.database();

        // Check authentication status on page load
        document.addEventListener('DOMContentLoaded', function() {
            checkAuthStatus();
            
            // Setup event listeners
            setupEventListeners();
        });

        // Check authentication status
        function checkAuthStatus() {
            auth.onAuthStateChanged((user) => {
                if (user) {
                    // User is signed in
                    fetchUserData(user.uid);
                } else {
                    // User is signed out
                    updateUI(null);
                }
            });
        }

        // Fetch user data from Firebase
        function fetchUserData(userId) {
            const userRef = database.ref('users/' + userId);
            
            userRef.once('value')
                .then((snapshot) => {
                    if (snapshot.exists()) {
                        const userData = snapshot.val();
                        updateUI(userData);
                    } else {
                        console.log("No user data available");
                        updateUI(null);
                    }
                })
                .catch((error) => {
                    console.error("Error fetching user data:", error);
                    updateUI(null);
                });
        }

        // Update UI based on user data
        function updateUI(userData) {
            const authButtons = document.querySelector('.auth-buttons');
            const profileContainer = document.querySelector('.profile-container');
            
            if (userData) {
                // User is logged in
                authButtons.style.display = 'none';
                profileContainer.style.display = 'block';
                
                // Update profile information
                document.getElementById('userName').textContent = userData.name || 'User';
                document.getElementById('userEmail').textContent = userData.email || '';
                
                // Update role
                const roleElement = document.getElementById('userRole');
                if (userData.role) {
                    roleElement.textContent = userData.role.charAt(0).toUpperCase() + userData.role.slice(1);
                } else {
                    roleElement.textContent = 'Customer';
                }
                
            } else {
                // User is not logged in
                authButtons.style.display = 'flex';
                profileContainer.style.display = 'none';
            }
        }

        // Check authentication before accessing services
        function checkAuth(serviceName) {
            const user = auth.currentUser;
            if (!user) {
                const modal = document.getElementById('loginModal');
                const modalText = modal.querySelector('p');
                modalText.textContent = `You need to be logged in to access ${serviceName}. Please login or sign up to continue.`;
                modal.style.display = 'flex';
                return false;
            }
            return true;
        }

        // Logout function
        function logout() {
            auth.signOut().then(() => {
                // Sign-out successful
                console.log("User signed out successfully");
                updateUI(null);
                document.querySelector('.profile-dropdown').classList.remove('active');
                alert('You have been logged out successfully.');
            }).catch((error) => {
                console.error("Error signing out:", error);
                alert('Error logging out. Please try again.');
            });
        }

        // Redirect to login page
        function redirectToLogin() {
            window.location.href = 'login.html';
        }

        // Close modal
        function closeModal() {
            document.getElementById('loginModal').style.display = 'none';
        }

        // Toggle profile dropdown
        function toggleProfileDropdown() {
            const dropdown = document.querySelector('.profile-dropdown');
            dropdown.classList.toggle('active');
        }

        // Scroll to section
        function scrollToSection(id) {
            const element = document.getElementById(id);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth' });
            }
        }

        // Setup all event listeners
        function setupEventListeners() {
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

            // Profile dropdown functionality
            document.querySelector('.profile-icon').addEventListener('click', function(e) {
                e.stopPropagation();
                toggleProfileDropdown();
            });

            // Close profile dropdown when clicking outside
            document.addEventListener('click', function() {
                document.querySelector('.profile-dropdown').classList.remove('active');
            });

            // Prevent profile dropdown from closing when clicking inside it
            document.querySelector('.profile-dropdown').addEventListener('click', function(e) {
                e.stopPropagation();
            });

            // Smooth scroll for all navigation links
            document.querySelectorAll('a[href^="#"]').forEach(anchor => {
                anchor.addEventListener('click', function(e) {
                    e.preventDefault();
                    const target = document.querySelector(this.getAttribute('href'));
                    if (target) {
                        target.scrollIntoView({ behavior: 'smooth' });
                    }
                });
            });

            // Add hover animation to service cards
            document.querySelectorAll('.service-card').forEach(card => {
                card.addEventListener('mouseenter', function() {
                    this.style.animation = 'none';
                });
            });
        }