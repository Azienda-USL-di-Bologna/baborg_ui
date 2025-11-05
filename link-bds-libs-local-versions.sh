#!/bin/bash

# Define the parent directory path of the project should be usually placed 
parent_directory="../babel-ui-bds-libs/"

# Check if the parent directory doesn't exist it will ask for the project directory
if [ ! -d "$parent_directory" ]; then
	# Prompt the user for the parent directory where the packages are located
	read -p "Enter the directory path ending with 'babel-ui-bds-libs/': " parent_directory

	# Check if the parent directory ends with 'babel-ui-bds-libs/'
	if [[ ! "$parent_directory" =~ babel-ui-bds-libs/$ ]]; then
		echo "Parent directory should end with 'babel-ui-bds-libs/'"
		exit 1
	fi
fi

# Navigate to the 'projects' directory within the parent directory
projects_directory="${parent_directory}projects/bds"

# Check if the projects directory exists
if [ ! -d "$projects_directory" ]; then
	echo "Projects directory not found: $projects_directory"
	exit 1
fi

# Define an array of expected package names to be updated
propose_packages=("common-components" "common-tools" "internauta-model" "jwt-login" "next-sdr" "primeng-plugin" "rubrint")

# Initialize an empty array to store the final list of expected package names
expected_packages=()

# Flag to indicate whether 'a' was selected
include_all=false

# Iterate through the existing array and ask the user if they want to include each package
for expected_package_name in "${propose_packages[@]}"; do
    if ! "$include_all"; then
        read -p "Do you want to include the package '$expected_package_name'? (y/n/a = yes to all rest)[yes]: " include_package
        include_package=${include_package,,}  # Convert to lowercase for case-insensitive comparison
    fi
    
    # Check if the user provided input, and if not, add the package name by default
    if [ -z "$include_package" ]; then
        include_package="y"
    fi
    
    if [ "$include_package" == "y" ] || [ "$include_package" == "a" ]; then
        expected_packages+=("$expected_package_name")
		echo "The package '$expected_package_name' will be included."
    else
		echo "The package '$expected_package_name' will not be included."
	fi
    
    if [ "$include_package" == "a" ]; then
        include_all=true  # Set the flag to include all remaining packages
    fi
done

# Loop to update all expected packages
for expected_package_name in "${expected_packages[@]}"; do
    # Navigate to the directory corresponding to the expected package name
    package_directory="$projects_directory/$expected_package_name"

    # Check if the package directory exists
    if [ ! -d "$package_directory" ]; then
        echo "$package_directory not found"
        continue
    fi

    # Define the path to package.json in the package directory
    package_json_directory="$package_directory/package.json"

	# Check if package.json exists in the package directory													   
    if [ ! -f "$package_json_directory" ]; then
        echo "package.json not found in $package_directory"
        continue
    fi

    # Get the current version of the package from package.json
    current_version=$(grep -oE "\"version\":\s*\"[0-9]+\.[0-9]+\.[0-9]+\"" "$package_json_directory" | grep -oE "[0-9]+\.[0-9]+\.[0-9]+")

    # Check if the current version is empty (package not found in package.json)
    if [ -z "$current_version" ]; then
        echo "Version not found in $package_json_directory"
        continue
    fi
	
	command_install="npm -C '$package_directory' install"
	command_link="npm -C '$package_directory' link"
	command_link_here="npm link @bds/$expected_package_name"

	# Check if the package name exists in the script's package.json
    if grep -q "\"@bds/$expected_package_name\":" package.json; then
	
		output_install=$(eval "$command_install" 2>&1)
		if [[ $output_install != *"npm ERR!"* ]]; then
			output_link=$(eval "$command_link" 2>&1)
			if [[ $output_link != *"npm ERR!"* ]]; then
				output_link_here=$(eval "$command_link_here" 2>&1)
				if [[ $output_link_here != *"npm ERR!"* ]]; then
					echo "Succeeded command:$command_link_here"
				else
					echo -e "Failed command:$command_link_here\nError message: $output_link_here"
				fi
			else
				echo -e "Failed command:$command_link\nError message: $output_link"
			fi
		else
			echo -e "Failed command:$command_install\nError message: $output_install"
		fi
		
        # Check if the current version is not present in the script's package.json
        if ! grep -q "\"@bds/$expected_package_name\": \"$current_version\"" package.json \
			&& ! grep -q "\"@bds/$expected_package_name\": \"^$current_version\"" package.json; then
				# Update the dependency version in the script's package.json
				sed -E -i "s/(\"@bds\/$expected_package_name\":\s*\"[0-9]+\.[0-9]+\.[0-9]+(\^[0-9]+\.[0-9]+\.[0-9]+)?\")/\"@bds\/$expected_package_name\": \"$current_version\"/" package.json
				echo "Updated @bds/$expected_package_name to version $current_version"
        else
            echo "@bds/$expected_package_name already at version $current_version in package.json"
        fi
    else
        echo "@bds/$expected_package_name not found in package.json"
    fi
done